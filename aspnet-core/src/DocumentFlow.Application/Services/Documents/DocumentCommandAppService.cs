using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Abp;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Authorization.Users;
using Abp.Domain.Entities;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Abp.Extensions;
using Abp.Linq.Extensions;
using Abp.Notifications;
using Abp.Organizations;
using Abp.Runtime.Session;
using Abp.Timing;
using Abp.UI;
using DocumentFlow.Authorization;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Common;
using DocumentFlow.Delegations;
using DocumentFlow.Documents.Dto;
using DocumentFlow.Organizations;
using DocumentFlow.Templates;
using DocumentFlow.Workflows;
using DocumentFlow.Workflows.Engine;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.Documents;

/// <summary>
/// CQRS Command Service: Chuyên trách các thao tác ghi và chuyển đổi trạng thái hồ sơ.
/// Quản lý Transaction, WorkflowEngine, RowVersion, Idempotency-Key và SignalR notification.
/// </summary>
[AbpAuthorize(PermissionNames.DocumentFlow_Documents)]
public class DocumentCommandAppService : DocumentFlowAppServiceBase, IDocumentCommandAppService
{
    private readonly IRepository<Document, Guid> _documentRepository;
    private readonly IRepository<DocumentTemplate, Guid> _templateRepository;
    private readonly IRepository<TemplateVersion, Guid> _versionRepository;
    private readonly IRepository<DocumentFieldValue, long> _fieldValueRepository;
    private readonly IRepository<DocumentAttachment, Guid> _attachmentRepository;
    private readonly IRepository<DocumentNumberSequence> _sequenceRepository;
    private readonly IRepository<DocumentHistory, long> _historyRepository;
    private readonly IRepository<WorkflowInstance, Guid> _instanceRepository;
    private readonly IRepository<ExecutionToken, Guid> _tokenRepository;
    private readonly IRepository<WorkflowTask, Guid> _taskRepository;
    private readonly IRepository<WorkflowTaskAssignee, long> _assigneeRepository;
    private readonly IRepository<Delegation, Guid> _delegationRepository;
    private readonly IRepository<IdempotencyRecord, long> _idempotencyRepository;
    private readonly IRepository<OrganizationUnit, long> _ouRepository;
    private readonly IRepository<UserOrganizationUnit, long> _userOuRepository;
    private readonly IRepository<OrganizationUnitUserRole, long> _ouUserRoleRepository;
    private readonly IRepository<UserRole, long> _userRoleRepository;
    private readonly IRepository<Role, int> _roleRepository;
    private readonly INotificationPublisher _notificationPublisher;
    private readonly IDocumentQueryAppService _queryAppService;
    private readonly WorkflowEngine _workflowEngine = new();

    public IHttpContextAccessor HttpContextAccessor { get; set; }

    public DocumentCommandAppService(
        IRepository<Document, Guid> documentRepository,
        IRepository<DocumentTemplate, Guid> templateRepository,
        IRepository<TemplateVersion, Guid> versionRepository,
        IRepository<DocumentFieldValue, long> fieldValueRepository,
        IRepository<DocumentAttachment, Guid> attachmentRepository,
        IRepository<DocumentNumberSequence> sequenceRepository,
        IRepository<DocumentHistory, long> historyRepository,
        IRepository<WorkflowInstance, Guid> instanceRepository,
        IRepository<ExecutionToken, Guid> tokenRepository,
        IRepository<WorkflowTask, Guid> taskRepository,
        IRepository<WorkflowTaskAssignee, long> assigneeRepository,
        IRepository<Delegation, Guid> delegationRepository,
        IRepository<IdempotencyRecord, long> idempotencyRepository,
        IRepository<OrganizationUnit, long> ouRepository,
        IRepository<UserOrganizationUnit, long> userOuRepository,
        IRepository<OrganizationUnitUserRole, long> ouUserRoleRepository,
        IRepository<UserRole, long> userRoleRepository,
        IRepository<Role, int> roleRepository,
        INotificationPublisher notificationPublisher,
        IDocumentQueryAppService queryAppService)
    {
        _documentRepository = documentRepository;
        _templateRepository = templateRepository;
        _versionRepository = versionRepository;
        _fieldValueRepository = fieldValueRepository;
        _attachmentRepository = attachmentRepository;
        _sequenceRepository = sequenceRepository;
        _historyRepository = historyRepository;
        _instanceRepository = instanceRepository;
        _tokenRepository = tokenRepository;
        _taskRepository = taskRepository;
        _assigneeRepository = assigneeRepository;
        _delegationRepository = delegationRepository;
        _idempotencyRepository = idempotencyRepository;
        _ouRepository = ouRepository;
        _userOuRepository = userOuRepository;
        _ouUserRoleRepository = ouUserRoleRepository;
        _userRoleRepository = userRoleRepository;
        _roleRepository = roleRepository;
        _notificationPublisher = notificationPublisher;
        _queryAppService = queryAppService;
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<DocumentDto> CreateAsync(CreateDocumentInput input)
    {
        var template = await _templateRepository.GetAll()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == input.TemplateId);

        if (template == null || !template.IsActive)
        {
            throw new UserFriendlyException("Loại hồ sơ không tồn tại hoặc đang ngừng hoạt động.");
        }

        if (!template.CurrentPublishedVersionId.HasValue)
        {
            throw new UserFriendlyException("Loại hồ sơ này chưa có phiên bản nào được phát hành.");
        }

        var version = await _versionRepository.GetAll()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == template.CurrentPublishedVersionId.Value);

        if (version == null)
        {
            throw new UserFriendlyException("Không tìm thấy phiên bản đã phát hành của loại hồ sơ.");
        }

        var docId = SequentialGuidGenerator.Instance.Create();
        var doc = new Document(
            docId,
            template.Id,
            version.Id,
            input.Title,
            input.CreatorOuId,
            input.Data,
            AbpSession.TenantId);

        await _documentRepository.InsertAsync(doc);
        await LinkAttachmentsAsync(doc.Id, input.AttachmentIds);
        await SyncIndexedFieldValuesAsync(doc.Id, version.FormSchema, doc.Data);

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            DocumentHistoryAction.Created,
            actorUserId: AbpSession.GetUserId(),
            comment: "Khởi tạo hồ sơ nháp",
            tenantId: AbpSession.TenantId));

        await CurrentUnitOfWork.SaveChangesAsync();

        return await _queryAppService.GetDetailAsync(doc.Id);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<DocumentDto> UpdateAsync(UpdateDocumentInput input)
    {
        var doc = await _documentRepository.FirstOrDefaultAsync(input.Id);
        if (doc == null)
        {
            throw new EntityNotFoundException(typeof(Document), input.Id);
        }

        if (doc.CreatorUserId != AbpSession.GetUserId())
        {
            throw new UserFriendlyException("Chỉ người tạo mới được chỉnh sửa hồ sơ này.");
        }

        VerifyRowVersion(doc.RowVersion, input.RowVersion);

        doc.UpdateDraft(input.Title, input.Data, input.CreatorOuId);
        await LinkAttachmentsAsync(doc.Id, input.AttachmentIds);

        var version = await _versionRepository.GetAll()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == doc.TemplateVersionId);

        if (version != null)
        {
            await SyncIndexedFieldValuesAsync(doc.Id, version.FormSchema, doc.Data);
        }

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            DocumentHistoryAction.Updated,
            actorUserId: AbpSession.GetUserId(),
            comment: "Cập nhật nội dung hồ sơ",
            tenantId: AbpSession.TenantId));

        await CurrentUnitOfWork.SaveChangesAsync();

        return await _queryAppService.GetDetailAsync(doc.Id);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public async Task<DocumentDto> SubmitAsync(SubmitDocumentInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var cached = await TryGetIdempotentResponseAsync<DocumentDto>(currentUserId);
        if (cached != null)
        {
            return cached;
        }

        var doc = await _documentRepository.FirstOrDefaultAsync(input.DocumentId);
        if (doc == null)
        {
            throw new EntityNotFoundException(typeof(Document), input.DocumentId);
        }

        if (doc.CreatorUserId != currentUserId)
        {
            throw new UserFriendlyException("Chỉ người tạo mới được gửi hồ sơ này.");
        }

        VerifyRowVersion(doc.RowVersion, input.RowVersion);

        var template = await _templateRepository.FirstOrDefaultAsync(doc.TemplateId);
        var targetVersionId = doc.Status == DocumentStatus.Draft && template.CurrentPublishedVersionId.HasValue
            ? template.CurrentPublishedVersionId.Value
            : doc.TemplateVersionId;

        var version = await _versionRepository.FirstOrDefaultAsync(targetVersionId);
        if (version == null)
        {
            throw new UserFriendlyException("Không tìm thấy phiên bản quy trình để gửi hồ sơ.");
        }

        var workflowDef = WorkflowDefinitionValidator.ParseAndValidate(version.WorkflowDefinition);
        var formData = ParseFormData(doc.Data);
        var engineResult = _workflowEngine.Start(workflowDef, formData);

        var docNo = string.IsNullOrWhiteSpace(doc.DocumentNo)
            ? await GenerateDocumentNoAsync(template.Id, template.Code)
            : doc.DocumentNo;

        var isResubmit = doc.Status == DocumentStatus.Returned;
        var now = Clock.Now;
        var firstStepName = engineResult.NewTasks.Count > 0
            ? string.Join(", ", engineResult.NewTasks.Select(t => t.StepName))
            : null;

        doc.MarkSubmitted(docNo, version.Id, firstStepName, now);

        var instanceId = SequentialGuidGenerator.Instance.Create();
        var instance = new WorkflowInstance(
            instanceId,
            doc.Id,
            version.Id,
            doc.SubmitCount,
            now,
            AbpSession.TenantId);

        await _instanceRepository.InsertAsync(instance);

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            isResubmit ? DocumentHistoryAction.Resubmitted : DocumentHistoryAction.Submitted,
            actorUserId: currentUserId,
            instanceId: instanceId,
            comment: isResubmit ? "Gửi lại hồ sơ sau chỉnh sửa" : "Gửi hồ sơ vào quy trình phê duyệt",
            tenantId: AbpSession.TenantId));

        if (engineResult.IsWorkflowCompleted)
        {
            doc.TransitionStatus(DocumentStatus.Approved, null, now);
            instance.Finish(WorkflowInstanceStatus.Completed, now);
        }
        else
        {
            await CreateTasksAndNotifyAsync(doc, instanceId, engineResult.NewTasks, now);
        }

        await CurrentUnitOfWork.SaveChangesAsync();

        var resultDto = await _queryAppService.GetDetailAsync(doc.Id);
        await SaveIdempotencyRecordAsync(currentUserId, resultDto);
        return resultDto;
    }

    public async Task<DocumentDto> ApproveTaskAsync(ActOnTaskInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var cached = await TryGetIdempotentResponseAsync<DocumentDto>(currentUserId);
        if (cached != null)
        {
            return cached;
        }

        var (task, assignee, doc, instance) = await LoadAndValidatePendingTaskAsync(input, currentUserId);
        var now = Clock.Now;

        assignee.RecordAction(AssigneeAction.Approved, input.Comment, now);

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            DocumentHistoryAction.Approved,
            actorUserId: currentUserId,
            onBehalfOfUserId: assignee.OriginalUserId,
            instanceId: instance.Id,
            taskId: task.Id,
            nodeId: task.NodeId,
            stepName: task.StepName,
            comment: input.Comment,
            tenantId: AbpSession.TenantId));

        // Kiểm tra task đã hoàn thành chưa (mode Any hoặc All)
        var allAssignees = await _assigneeRepository.GetAll()
            .Where(a => a.TaskId == task.Id)
            .ToListAsync();

        var isTaskDone = task.ApprovalMode == ApprovalMode.Any ||
                         allAssignees.All(a => a.Id == assignee.Id || a.Action == AssigneeAction.Approved);

        if (isTaskDone)
        {
            task.Complete(WorkflowTaskStatus.Approved, now);

            var token = await _tokenRepository.FirstOrDefaultAsync(task.TokenId);
            token.Complete(now);

            var version = await _versionRepository.FirstOrDefaultAsync(instance.TemplateVersionId);
            var workflowDef = WorkflowDefinitionValidator.ParseAndValidate(version.WorkflowDefinition);
            var formData = ParseFormData(doc.Data);

            var allTokens = await _tokenRepository.GetAll()
                .AsNoTracking()
                .Where(t => t.InstanceId == instance.Id)
                .Select(t => new TokenRuntimeState
                {
                    TokenId = t.Id,
                    NodeId = t.NodeId,
                    ParentTokenId = t.ParentTokenId,
                    SplitNodeId = t.SplitNodeId,
                    Status = t.Status
                })
                .ToListAsync();

            var currentTokenState = allTokens.First(t => t.TokenId == token.Id);
            var advanceResult = _workflowEngine.AdvanceAfterApproval(workflowDef, formData, currentTokenState, allTokens);

            if (advanceResult.NewTasks.Count > 0)
            {
                await CreateTasksAndNotifyAsync(doc, instance.Id, advanceResult.NewTasks, now);
                var nextNames = await GetActiveStepNamesAsync(instance.Id, advanceResult.NewTasks);
                doc.TransitionStatus(DocumentStatus.InProgress, nextNames);
            }
            else if (advanceResult.IsWorkflowCompleted)
            {
                // Kiểm tra còn token nào khác đang chờ không (ví dụ nhánh song song khác chưa xong)
                var hasOtherPending = await _taskRepository.GetAll()
                    .AnyAsync(t => t.InstanceId == instance.Id && t.Id != task.Id && t.Status == WorkflowTaskStatus.Pending);

                if (!hasOtherPending)
                {
                    doc.TransitionStatus(DocumentStatus.Approved, null, now);
                    instance.Finish(WorkflowInstanceStatus.Completed, now);

                    await _historyRepository.InsertAsync(new DocumentHistory(
                        doc.Id,
                        DocumentHistoryAction.Completed,
                        actorUserId: null,
                        instanceId: instance.Id,
                        comment: "Hồ sơ đã hoàn tất phê duyệt",
                        tenantId: AbpSession.TenantId));

                    await NotifyUsersAsync(
                        new[] { doc.CreatorUserId ?? 0 },
                        $"Hồ sơ {doc.DocumentNo} đã được phê duyệt hoàn tất.",
                        doc.Id,
                        "DocumentFlow.DocumentApproved",
                        NotificationSeverity.Success);
                }
            }
        }

        await CurrentUnitOfWork.SaveChangesAsync();

        var resultDto = await _queryAppService.GetDetailAsync(doc.Id);
        await SaveIdempotencyRecordAsync(currentUserId, resultDto);
        return resultDto;
    }

    public async Task<DocumentDto> ReturnTaskAsync(ActOnTaskInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var cached = await TryGetIdempotentResponseAsync<DocumentDto>(currentUserId);
        if (cached != null)
        {
            return cached;
        }

        if (string.IsNullOrWhiteSpace(input.Comment))
        {
            throw new UserFriendlyException("Vui lòng nhập lý do trả lại hồ sơ.");
        }

        var (task, assignee, doc, instance) = await LoadAndValidatePendingTaskAsync(input, currentUserId);
        var now = Clock.Now;

        assignee.RecordAction(AssigneeAction.Returned, input.Comment, now);
        task.Complete(WorkflowTaskStatus.Returned, now);

        await CancelOtherPendingTasksAsync(instance.Id, task.Id, now);
        instance.Finish(WorkflowInstanceStatus.Returned, now);
        doc.TransitionStatus(DocumentStatus.Returned, null);

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            DocumentHistoryAction.Returned,
            actorUserId: currentUserId,
            onBehalfOfUserId: assignee.OriginalUserId,
            instanceId: instance.Id,
            taskId: task.Id,
            nodeId: task.NodeId,
            stepName: task.StepName,
            comment: input.Comment,
            tenantId: AbpSession.TenantId));

        await NotifyUsersAsync(
            new[] { doc.CreatorUserId ?? 0 },
            $"Hồ sơ {doc.DocumentNo} đã bị trả lại: {input.Comment}",
            doc.Id,
            "DocumentFlow.DocumentReturned",
            NotificationSeverity.Warn);

        await CurrentUnitOfWork.SaveChangesAsync();

        var resultDto = await _queryAppService.GetDetailAsync(doc.Id);
        await SaveIdempotencyRecordAsync(currentUserId, resultDto);
        return resultDto;
    }

    public async Task<DocumentDto> RejectTaskAsync(ActOnTaskInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var cached = await TryGetIdempotentResponseAsync<DocumentDto>(currentUserId);
        if (cached != null)
        {
            return cached;
        }

        if (string.IsNullOrWhiteSpace(input.Comment))
        {
            throw new UserFriendlyException("Vui lòng nhập lý do từ chối hồ sơ.");
        }

        var (task, assignee, doc, instance) = await LoadAndValidatePendingTaskAsync(input, currentUserId);
        var now = Clock.Now;

        assignee.RecordAction(AssigneeAction.Rejected, input.Comment, now);
        task.Complete(WorkflowTaskStatus.Rejected, now);

        await CancelOtherPendingTasksAsync(instance.Id, task.Id, now);
        instance.Finish(WorkflowInstanceStatus.Rejected, now);
        doc.TransitionStatus(DocumentStatus.Rejected, null, now);

        await _historyRepository.InsertAsync(new DocumentHistory(
            doc.Id,
            DocumentHistoryAction.Rejected,
            actorUserId: currentUserId,
            onBehalfOfUserId: assignee.OriginalUserId,
            instanceId: instance.Id,
            taskId: task.Id,
            nodeId: task.NodeId,
            stepName: task.StepName,
            comment: input.Comment,
            tenantId: AbpSession.TenantId));

        await NotifyUsersAsync(
            new[] { doc.CreatorUserId ?? 0 },
            $"Hồ sơ {doc.DocumentNo} đã bị từ chối: {input.Comment}",
            doc.Id,
            "DocumentFlow.DocumentRejected",
            NotificationSeverity.Error);

        await CurrentUnitOfWork.SaveChangesAsync();

        var resultDto = await _queryAppService.GetDetailAsync(doc.Id);
        await SaveIdempotencyRecordAsync(currentUserId, resultDto);
        return resultDto;
    }

    private async Task<(WorkflowTask task, WorkflowTaskAssignee assignee, Document doc, WorkflowInstance instance)>
        LoadAndValidatePendingTaskAsync(ActOnTaskInput input, long currentUserId)
    {
        var task = await _taskRepository.FirstOrDefaultAsync(input.TaskId);
        if (task == null || task.Status != WorkflowTaskStatus.Pending)
        {
            throw new UserFriendlyException("Nhiệm vụ không tồn tại hoặc đã được xử lý trước đó.");
        }

        VerifyRowVersion(task.RowVersion, input.RowVersion);

        var assignee = await _assigneeRepository.FirstOrDefaultAsync(
            a => a.TaskId == task.Id && a.UserId == currentUserId && a.ActedTime == null);

        if (assignee == null)
        {
            throw new UserFriendlyException("Bạn không có quyền hoặc đã xử lý bước này rồi.");
        }

        var doc = await _documentRepository.FirstOrDefaultAsync(task.DocumentId);
        var instance = await _instanceRepository.FirstOrDefaultAsync(task.InstanceId);

        return (task, assignee, doc, instance);
    }

    private async Task CreateTasksAndNotifyAsync(
        Document doc,
        Guid instanceId,
        List<StepTaskInstruction> instructions,
        DateTime now)
    {
        var notifyUserIds = new HashSet<long>();

        foreach (var inst in instructions)
        {
            var tokenId = SequentialGuidGenerator.Instance.Create();
            var token = new ExecutionToken(
                tokenId,
                instanceId,
                inst.NodeId,
                now,
                inst.ParentTokenId,
                inst.SplitNodeId);

            await _tokenRepository.InsertAsync(token);

            var taskId = SequentialGuidGenerator.Instance.Create();
            var task = new WorkflowTask(
                taskId,
                instanceId,
                doc.Id,
                tokenId,
                inst.NodeId,
                inst.StepName,
                inst.ApprovalMode,
                now,
                tenantId: AbpSession.TenantId);

            await _taskRepository.InsertAsync(task);

            var baseUserIds = await ResolveAssigneesAsync(inst.AssigneeConfig, doc.CreatorOuId);
            if (baseUserIds.Count == 0)
            {
                throw new UserFriendlyException(
                    $"Không tìm thấy người xử lý cho bước '{inst.StepName}'. Vui lòng kiểm tra lại cấu hình nhân sự/vai trò.");
            }

            // Tối ưu N+1: gom và truy vấn toàn bộ ủy quyền còn hiệu lực cho danh sách baseUserIds trong 1 câu query duy nhất
            var activeDelegations = await _delegationRepository.GetAll()
                .AsNoTracking()
                .Where(d => baseUserIds.Contains(d.FromUserId) &&
                            d.IsActive &&
                            d.StartDate <= now &&
                            d.EndDate >= now &&
                            (d.TemplateId == null || d.TemplateId == doc.TemplateId))
                .Select(d => new { d.Id, d.FromUserId, d.ToUserId })
                .ToListAsync();

            var delegationsByFromUser = activeDelegations
                .GroupBy(d => d.FromUserId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var addedUserIds = new HashSet<long>();
            foreach (var uid in baseUserIds)
            {
                if (addedUserIds.Add(uid))
                {
                    await _assigneeRepository.InsertAsync(new WorkflowTaskAssignee(taskId, uid));
                    notifyUserIds.Add(uid);
                }

                if (delegationsByFromUser.TryGetValue(uid, out var userDelegations))
                {
                    foreach (var del in userDelegations)
                    {
                        if (addedUserIds.Add(del.ToUserId))
                        {
                            await _assigneeRepository.InsertAsync(new WorkflowTaskAssignee(
                                taskId,
                                del.ToUserId,
                                originalUserId: uid,
                                delegationId: del.Id));
                            notifyUserIds.Add(del.ToUserId);
                        }
                    }
                }
            }

            await _historyRepository.InsertAsync(new DocumentHistory(
                doc.Id,
                DocumentHistoryAction.StepStarted,
                actorUserId: null,
                instanceId: instanceId,
                taskId: taskId,
                nodeId: inst.NodeId,
                stepName: inst.StepName,
                comment: $"Bắt đầu bước: {inst.StepName}",
                tenantId: AbpSession.TenantId));
        }

        await NotifyUsersAsync(
            notifyUserIds,
            $"Hồ sơ {doc.DocumentNo} ({doc.Title}) cần bạn phê duyệt.",
            doc.Id);
    }

    private async Task<List<long>> ResolveAssigneesAsync(AssigneeConfig config, long creatorOuId)
    {
        if (config == null)
        {
            return new List<long>();
        }

        switch (config.Type)
        {
            case AssigneeTypes.SpecificUsers:
                return config.UserIds?.Distinct().ToList() ?? new List<long>();

            case AssigneeTypes.Role:
                if (string.IsNullOrWhiteSpace(config.RoleName)) return new List<long>();
                var role = await _roleRepository.GetAll().AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Name == config.RoleName);
                if (role == null) return new List<long>();
                return await _userRoleRepository.GetAll().AsNoTracking()
                    .Where(ur => ur.RoleId == role.Id)
                    .Select(ur => ur.UserId)
                    .Distinct()
                    .ToListAsync();

            case AssigneeTypes.OrganizationUnit:
                if (!config.OrganizationUnitId.HasValue) return new List<long>();
                return await _userOuRepository.GetAll().AsNoTracking()
                    .Where(uou => uou.OrganizationUnitId == config.OrganizationUnitId.Value)
                    .Select(uou => uou.UserId)
                    .Distinct()
                    .ToListAsync();

            case AssigneeTypes.CreatorOuRole:
                if (string.IsNullOrWhiteSpace(config.RoleName)) return new List<long>();
                var targetRole = await _roleRepository.GetAll().AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Name == config.RoleName);
                if (targetRole == null) return new List<long>();

                // Tìm trong OU hiện tại; nếu không có thì leo lên OU cha
                long? currentOuId = creatorOuId;
                while (currentOuId.HasValue)
                {
                    // 1. Ưu tiên tìm trong OrganizationUnitUserRoles (bảng phân chức danh theo từng phòng ban)
                    var usersInOuWithRole = await _ouUserRoleRepository.GetAll()
                        .AsNoTracking()
                        .Where(x => x.OrganizationUnitId == currentOuId.Value && x.RoleId == targetRole.Id)
                        .Select(x => x.UserId)
                        .Distinct()
                        .ToListAsync();

                    // 2. Fallback tương thích: nếu phòng ban chưa gán chức vụ riêng, kiểm tra theo UserRoles thông thường
                    if (usersInOuWithRole.Count == 0)
                    {
                        usersInOuWithRole = await _userOuRepository.GetAll()
                            .AsNoTracking()
                            .Where(uou => uou.OrganizationUnitId == currentOuId.Value)
                            .Join(_userRoleRepository.GetAll().AsNoTracking().Where(ur => ur.RoleId == targetRole.Id),
                                uou => uou.UserId,
                                ur => ur.UserId,
                                (uou, ur) => uou.UserId)
                            .Distinct()
                            .ToListAsync();
                    }

                    if (usersInOuWithRole.Count > 0)
                    {
                        return usersInOuWithRole;
                    }

                    var ou = await _ouRepository.GetAll().AsNoTracking()
                        .Where(o => o.Id == currentOuId.Value)
                        .Select(o => new { o.ParentId })
                        .FirstOrDefaultAsync();

                    currentOuId = ou?.ParentId;
                }

                return new List<long>();

            case AssigneeTypes.SpecificOuRole:
                if (!config.OrganizationUnitId.HasValue || string.IsNullOrWhiteSpace(config.RoleName))
                    return new List<long>();

                var roleInOu = await _roleRepository.GetAll().AsNoTracking()
                    .FirstOrDefaultAsync(r => r.Name == config.RoleName);
                if (roleInOu == null) return new List<long>();

                var targetOuId = config.OrganizationUnitId.Value;

                // 1. Ưu tiên tìm trong OrganizationUnitUserRoles của đúng phòng ban chỉ định
                var usersInSpecificOu = await _ouUserRoleRepository.GetAll()
                    .AsNoTracking()
                    .Where(x => x.OrganizationUnitId == targetOuId && x.RoleId == roleInOu.Id)
                    .Select(x => x.UserId)
                    .Distinct()
                    .ToListAsync();

                // 2. Fallback: nếu phòng ban chưa gán chức vụ riêng, kiểm tra theo UserOrganizationUnit + UserRole
                if (usersInSpecificOu.Count == 0)
                {
                    usersInSpecificOu = await _userOuRepository.GetAll()
                        .AsNoTracking()
                        .Where(uou => uou.OrganizationUnitId == targetOuId)
                        .Join(_userRoleRepository.GetAll().AsNoTracking().Where(ur => ur.RoleId == roleInOu.Id),
                            uou => uou.UserId,
                            ur => ur.UserId,
                            (uou, ur) => uou.UserId)
                        .Distinct()
                        .ToListAsync();
                }

                return usersInSpecificOu;

            default:
                return new List<long>();
        }
    }

    private async Task CancelOtherPendingTasksAsync(Guid instanceId, Guid exceptTaskId, DateTime now)
    {
        var others = await _taskRepository.GetAll()
            .Where(t => t.InstanceId == instanceId && t.Id != exceptTaskId && t.Status == WorkflowTaskStatus.Pending)
            .ToListAsync();

        if (others.Count == 0) return;

        // Tối ưu N+1: gom và truy vấn toàn bộ tokens trong 1 câu query duy nhất
        var tokenIds = others.Select(o => o.TokenId).Distinct().ToList();
        var tokens = await _tokenRepository.GetAll()
            .Where(t => tokenIds.Contains(t.Id))
            .ToListAsync();
        var tokenMap = tokens.ToDictionary(t => t.Id);

        foreach (var other in others)
        {
            other.Complete(WorkflowTaskStatus.Cancelled, now);
            if (tokenMap.TryGetValue(other.TokenId, out var token))
            {
                token.Cancel();
            }
        }
    }

    private async Task<string> GetActiveStepNamesAsync(Guid instanceId, List<StepTaskInstruction> newTasks)
    {
        var existingPending = await _taskRepository.GetAll()
            .AsNoTracking()
            .Where(t => t.InstanceId == instanceId && t.Status == WorkflowTaskStatus.Pending)
            .Select(t => t.StepName)
            .ToListAsync();

        var names = existingPending.Concat(newTasks.Select(n => n.StepName)).Distinct();
        return string.Join(", ", names);
    }

    private async Task<string> GenerateDocumentNoAsync(Guid templateId, string templateCode)
    {
        var year = Clock.Now.Year;
        var seq = await _sequenceRepository.GetAll()
            .FirstOrDefaultAsync(s => s.TemplateId == templateId && s.Year == year);

        int nextNo;
        if (seq == null)
        {
            seq = new DocumentNumberSequence(templateId, year, 1);
            await _sequenceRepository.InsertAsync(seq);
            nextNo = 1;
        }
        else
        {
            nextNo = seq.NextNumber();
        }

        return $"{templateCode}-{year}-{nextNo:D5}";
    }

    private async Task LinkAttachmentsAsync(Guid documentId, List<Guid> attachmentIds)
    {
        if (attachmentIds == null || attachmentIds.Count == 0)
        {
            return;
        }

        var attachments = await _attachmentRepository.GetAll()
            .Where(a => attachmentIds.Contains(a.Id) && a.DocumentId == null)
            .ToListAsync();

        foreach (var att in attachments)
        {
            att.LinkToDocument(documentId);
        }
    }

    private async Task SyncIndexedFieldValuesAsync(Guid documentId, string formSchemaJson, string dataJson)
    {
        if (string.IsNullOrWhiteSpace(formSchemaJson) || string.IsNullOrWhiteSpace(dataJson))
        {
            return;
        }

        var existing = await _fieldValueRepository.GetAll()
            .Where(x => x.DocumentId == documentId)
            .ToListAsync();

        foreach (var old in existing)
        {
            await _fieldValueRepository.DeleteAsync(old);
        }

        using var schemaDoc = JsonDocument.Parse(formSchemaJson);
        using var dataDoc = JsonDocument.Parse(dataJson);

        if (!schemaDoc.RootElement.TryGetProperty("fields", out var fieldsElem) ||
            fieldsElem.ValueKind != JsonValueKind.Array ||
            dataDoc.RootElement.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        foreach (var field in fieldsElem.EnumerateArray())
        {
            var isIndexed = field.TryGetProperty("indexed", out var idxProp) &&
                            idxProp.ValueKind == JsonValueKind.True;
            if (!isIndexed) continue;

            var key = field.TryGetProperty("key", out var kProp) ? kProp.GetString() : null;
            var type = field.TryGetProperty("type", out var tProp) ? tProp.GetString() : null;
            if (string.IsNullOrWhiteSpace(key) || !dataDoc.RootElement.TryGetProperty(key, out var valElem))
            {
                continue;
            }

            decimal? numVal = null;
            DateTime? dateVal = null;
            string textVal = null;

            if (type == "number" && valElem.ValueKind == JsonValueKind.Number && valElem.TryGetDecimal(out var dec))
            {
                numVal = dec;
            }
            else if (type == "date" && valElem.ValueKind == JsonValueKind.String &&
                     DateTime.TryParse(valElem.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var dt))
            {
                dateVal = dt;
            }
            else if (valElem.ValueKind == JsonValueKind.String)
            {
                var str = valElem.GetString();
                textVal = str?.Length > DocumentFieldValue.MaxTextValueLength
                    ? str.Substring(0, DocumentFieldValue.MaxTextValueLength)
                    : str;
            }

            await _fieldValueRepository.InsertAsync(new DocumentFieldValue(documentId, key, numVal, dateVal, textVal));
        }
    }

    private async Task NotifyUsersAsync(
        IEnumerable<long> userIds,
        string messageText,
        Guid documentId,
        string notificationName = "DocumentFlow.TaskAssigned",
        NotificationSeverity severity = NotificationSeverity.Info)
    {
        var targets = userIds.Where(id => id > 0)
            .Distinct()
            .Select(id => new UserIdentifier(AbpSession.TenantId, id))
            .ToArray();

        if (targets.Length == 0)
        {
            return;
        }

        await _notificationPublisher.PublishAsync(
            notificationName,
            new MessageNotificationData(messageText),
            new EntityIdentifier(typeof(Document), documentId),
            severity: severity,
            userIds: targets);
    }

    private static void VerifyRowVersion(byte[] currentRowVersion, string expectedBase64)
    {
        if (string.IsNullOrWhiteSpace(expectedBase64) || currentRowVersion == null)
        {
            return;
        }

        byte[] expectedBytes;
        try
        {
            expectedBytes = Convert.FromBase64String(expectedBase64);
        }
        catch (FormatException)
        {
            throw new UserFriendlyException("RowVersion không đúng định dạng.");
        }

        if (!currentRowVersion.SequenceEqual(expectedBytes))
        {
            throw new AbpDbConcurrencyException(
                "Hồ sơ hoặc nhiệm vụ đã được cập nhật bởi người khác. Vui lòng tải lại trang.");
        }
    }

    private string GetIdempotencyKey()
    {
        return HttpContextAccessor?.HttpContext?.Request?.Headers["Idempotency-Key"].FirstOrDefault();
    }

    private async Task<T> TryGetIdempotentResponseAsync<T>(long userId) where T : class
    {
        var key = GetIdempotencyKey();
        if (string.IsNullOrWhiteSpace(key)) return null;

        var existing = await _idempotencyRepository.GetAll()
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Key == key && r.UserId == userId);

        if (existing == null || string.IsNullOrWhiteSpace(existing.ResponseBody))
        {
            return null;
        }

        return JsonSerializer.Deserialize<T>(existing.ResponseBody);
    }

    private async Task SaveIdempotencyRecordAsync<T>(long userId, T responseDto)
    {
        var key = GetIdempotencyKey();
        if (string.IsNullOrWhiteSpace(key)) return;

        var path = HttpContextAccessor?.HttpContext?.Request?.Path.Value ?? string.Empty;
        var json = JsonSerializer.Serialize(responseDto);

        await _idempotencyRepository.InsertAsync(
            new IdempotencyRecord(key, userId, path, 200, json));
        await CurrentUnitOfWork.SaveChangesAsync();
    }

    private static Dictionary<string, object> ParseFormData(string dataJson)
    {
        if (string.IsNullOrWhiteSpace(dataJson))
        {
            return new Dictionary<string, object>();
        }

        return JsonSerializer.Deserialize<Dictionary<string, object>>(dataJson)
               ?? new Dictionary<string, object>();
    }

}
