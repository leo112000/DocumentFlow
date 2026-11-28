using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Dynamic.Core;
using System.Threading.Tasks;
using Abp;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Extensions;
using Abp.Linq.Extensions;
using Abp.Notifications;
using Abp.Runtime.Session;
using Abp.Timing;
using Abp.UI;
using DocumentFlow.Authorization;
using DocumentFlow.Delegations.Dto;
using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.Delegations;

[AbpAuthorize(PermissionNames.DocumentFlow_Delegations)]
public class DelegationAppService : DocumentFlowAppServiceBase, IDelegationAppService
{
    private static readonly IReadOnlyDictionary<string, string> AllowedSortColumns =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["creationTime"] = "CreationTime",
            ["startDate"] = "StartDate",
            ["endDate"] = "EndDate",
            ["isActive"] = "IsActive"
        };

    private readonly IRepository<Delegation, Guid> _delegationRepository;
    private readonly IRepository<WorkflowTask, Guid> _taskRepository;
    private readonly IRepository<WorkflowTaskAssignee, long> _assigneeRepository;
    private readonly INotificationPublisher _notificationPublisher;

    public DelegationAppService(
        IRepository<Delegation, Guid> delegationRepository,
        IRepository<WorkflowTask, Guid> taskRepository,
        IRepository<WorkflowTaskAssignee, long> assigneeRepository,
        INotificationPublisher notificationPublisher)
    {
        _delegationRepository = delegationRepository;
        _taskRepository = taskRepository;
        _assigneeRepository = assigneeRepository;
        _notificationPublisher = notificationPublisher;
    }

    public async Task<PagedResultDto<DelegationDto>> GetListAsync(GetDelegationsInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var canManageAll = await PermissionChecker.IsGrantedAsync(PermissionNames.DocumentFlow_Delegations_ManageAll);

        var query = _delegationRepository.GetAll()
            .AsNoTracking()
            .WhereIf(!canManageAll, x => x.FromUserId == currentUserId || x.ToUserId == currentUserId)
            .WhereIf(input.IsActive.HasValue, x => x.IsActive == input.IsActive.Value);

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                (x.Reason != null && x.Reason.Contains(kw)) ||
                x.FromUser.UserName.Contains(kw) ||
                x.ToUser.UserName.Contains(kw));
        }

        var totalCount = await query.CountAsync();
        var sorting = ResolveSorting(input.Sorting);
        var maxCount = Math.Min(input.MaxResultCount, GetDelegationsInput.MaxPageSize);

        var items = await query
            .OrderBy(sorting)
            .Skip(input.SkipCount)
            .Take(maxCount)
            .Select(x => new DelegationDto
            {
                Id = x.Id,
                FromUserId = x.FromUserId,
                FromUserName = x.FromUser.UserName,
                ToUserId = x.ToUserId,
                ToUserName = x.ToUser.UserName,
                StartDate = x.StartDate,
                EndDate = x.EndDate,
                Reason = x.Reason,
                IsActive = x.IsActive,
                CreationTime = x.CreationTime
            })
            .ToListAsync();

        return new PagedResultDto<DelegationDto>(totalCount, items);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Delegations_Manage)]
    public async Task<ListResultDto<DelegationUserLookupDto>> GetAssignableUsersAsync()
    {
        var currentUserId = AbpSession.GetUserId();
        var users = await UserManager.Users
            .AsNoTracking()
            .Where(u => u.IsActive && u.Id != currentUserId)
            .OrderBy(u => u.Surname)
            .ThenBy(u => u.Name)
            .Select(u => new DelegationUserLookupDto
            {
                Id = u.Id,
                UserName = u.UserName,
                FullName = (u.Surname + " " + u.Name).Trim()
            })
            .ToListAsync();

        return new ListResultDto<DelegationUserLookupDto>(users);
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Delegations_Manage)]
    public async Task<DelegationDto> CreateAsync(CreateDelegationInput input)
    {
        var currentUserId = AbpSession.GetUserId();
        var fromUserId = input.FromUserId ?? currentUserId;

        if (fromUserId != currentUserId &&
            !await PermissionChecker.IsGrantedAsync(PermissionNames.DocumentFlow_Delegations_ManageAll))
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.ForbiddenOperation,
                "Bạn không có quyền tạo ủy quyền thay cho người dùng khác.");
        }

        var toUser = await UserManager.Users
            .AsNoTracking()
            .Where(u => u.Id == input.ToUserId)
            .Select(u => new { u.Id, u.UserName })
            .FirstOrDefaultAsync();

        if (toUser == null)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.InvalidUser,
                "Người được ủy quyền không tồn tại.");
        }

        var fromUser = await UserManager.Users
            .AsNoTracking()
            .Where(u => u.Id == fromUserId)
            .Select(u => new { u.Id, u.UserName })
            .FirstOrDefaultAsync();

        if (fromUser == null)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.InvalidUser,
                "Người ủy quyền không tồn tại.");
        }

        var delegation = new Delegation(
            SequentialGuidGenerator.Instance.Create(),
            AbpSession.TenantId,
            fromUserId,
            input.ToUserId,
            input.StartDate,
            input.EndDate,
            input.Reason);

        await _delegationRepository.InsertAsync(delegation);
        await CurrentUnitOfWork.SaveChangesAsync();

        // Tự động gán quyền xử lý (WorkflowTaskAssignee) cho các nhiệm vụ đang chờ của fromUserId
        var now = Clock.Now;
        if (delegation.IsActive && delegation.StartDate <= now && delegation.EndDate >= now)
        {
            var pendingTaskIds = await (
                from t in _taskRepository.GetAll()
                join a in _assigneeRepository.GetAll() on t.Id equals a.TaskId
                where a.UserId == fromUserId &&
                      a.ActedTime == null &&
                      t.Status == WorkflowTaskStatus.Pending &&
                      (delegation.TemplateId == null || t.Document.TemplateId == delegation.TemplateId)
                select t.Id
            ).Distinct().ToListAsync();

            var existingToUserTaskIds = await _assigneeRepository.GetAll()
                .Where(a => pendingTaskIds.Contains(a.TaskId) && a.UserId == input.ToUserId)
                .Select(a => a.TaskId)
                .ToListAsync();

            foreach (var taskId in pendingTaskIds.Except(existingToUserTaskIds))
            {
                await _assigneeRepository.InsertAsync(new WorkflowTaskAssignee(
                    taskId,
                    input.ToUserId,
                    originalUserId: fromUserId,
                    delegationId: delegation.Id));
            }

            await CurrentUnitOfWork.SaveChangesAsync();
        }

        await _notificationPublisher.PublishAsync(
            "DocumentFlow.DelegationReceived",
            new MessageNotificationData($"{fromUser.UserName} đã ủy quyền xử lý hồ sơ cho bạn ({input.StartDate:dd/MM/yyyy} - {input.EndDate:dd/MM/yyyy})."),
            severity: NotificationSeverity.Info,
            userIds: new[] { new UserIdentifier(AbpSession.TenantId, input.ToUserId) });

        var dto = ObjectMapper.Map<DelegationDto>(delegation);
        dto.FromUserName = fromUser.UserName;
        dto.ToUserName = toUser.UserName;
        return dto;
    }

    [AbpAuthorize(PermissionNames.DocumentFlow_Delegations_Manage)]
    public async Task DeactivateAsync(EntityDto<Guid> input)
    {
        if (input == null || input.Id == Guid.Empty)
        {
            throw new UserFriendlyException("Mã ủy quyền không hợp lệ.");
        }

        var delegation = await _delegationRepository.GetAsync(input.Id);
        var currentUserId = AbpSession.GetUserId();

        if (delegation.FromUserId != currentUserId &&
            delegation.ToUserId != currentUserId &&
            !await PermissionChecker.IsGrantedAsync(PermissionNames.DocumentFlow_Delegations_ManageAll))
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.ForbiddenOperation,
                "Bạn chỉ có thể hủy ủy quyền do mình tạo hoặc nhận ủy quyền.");
        }

        delegation.Deactivate();

        // Thu hồi các assignee ủy quyền chưa xử lý gắn với delegation này
        var unactedAssignees = await _assigneeRepository.GetAll()
            .Where(a => a.DelegationId == delegation.Id && a.ActedTime == null)
            .ToListAsync();

        foreach (var assignee in unactedAssignees)
        {
            await _assigneeRepository.DeleteAsync(assignee);
        }

        await CurrentUnitOfWork.SaveChangesAsync();
    }

    private static string ResolveSorting(string sorting)
    {
        if (string.IsNullOrWhiteSpace(sorting))
        {
            return "CreationTime DESC";
        }

        var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0 || !AllowedSortColumns.TryGetValue(parts[0], out var column))
        {
            return "CreationTime DESC";
        }

        var direction = parts.Length > 1 && parts[1].Equals("ASC", StringComparison.OrdinalIgnoreCase)
            ? "ASC"
            : "DESC";

        return $"{column} {direction}";
    }
}
