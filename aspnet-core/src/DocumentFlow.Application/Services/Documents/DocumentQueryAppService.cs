using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Linq.Dynamic.Core;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Authorization.Users;
using Abp.Domain.Entities;
using Abp.Domain.Repositories;
using Abp.Extensions;
using Abp.Linq.Extensions;
using Abp.Organizations;
using Abp.Runtime.Session;
using Abp.Timing;
using Abp.UI;
using ClosedXML.Excel;
using DocumentFlow.Authorization;
using DocumentFlow.Documents.Dto;
using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.Documents;

/// <summary>
/// CQRS Query Service: Chuyên trách toàn bộ các thao tác đọc, tra cứu, thống kê và xuất báo cáo hồ sơ.
/// Mọi truy vấn bắt buộc đi qua ApplyDataScope() và sử dụng AsNoTracking() để đạt hiệu năng tối đa.
/// </summary>
[AbpAuthorize(PermissionNames.DocumentFlow_Documents)]
public class DocumentQueryAppService : DocumentFlowAppServiceBase, IDocumentQueryAppService
{
    private static readonly IReadOnlyDictionary<string, string> AllowedSortColumns =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["creationTime"] = "CreationTime",
            ["submittedTime"] = "SubmittedTime",
            ["documentNo"] = "DocumentNo",
            ["title"] = "Title",
            ["status"] = "Status"
        };

    private readonly IRepository<Document, Guid> _documentRepository;
    private readonly IRepository<DocumentHistory, long> _historyRepository;
    private readonly IRepository<WorkflowTask, Guid> _taskRepository;
    private readonly IRepository<WorkflowTaskAssignee, long> _assigneeRepository;
    private readonly IRepository<OrganizationUnit, long> _ouRepository;
    private readonly IRepository<UserOrganizationUnit, long> _userOuRepository;
    private readonly IRepository<DocumentAttachment, Guid> _attachmentRepository;

    public DocumentQueryAppService(
        IRepository<Document, Guid> documentRepository,
        IRepository<DocumentHistory, long> historyRepository,
        IRepository<WorkflowTask, Guid> taskRepository,
        IRepository<WorkflowTaskAssignee, long> assigneeRepository,
        IRepository<OrganizationUnit, long> ouRepository,
        IRepository<UserOrganizationUnit, long> userOuRepository,
        IRepository<DocumentAttachment, Guid> attachmentRepository)
    {
        _documentRepository = documentRepository;
        _historyRepository = historyRepository;
        _taskRepository = taskRepository;
        _assigneeRepository = assigneeRepository;
        _ouRepository = ouRepository;
        _userOuRepository = userOuRepository;
        _attachmentRepository = attachmentRepository;
    }

    public async Task<PagedResultDto<DocumentDto>> GetListAsync(GetDocumentsInput input)
    {
        var query = await BuildScopedDocumentQueryAsync();

        query = query
            .WhereIf(input.Status.HasValue, x => x.Status == input.Status.Value)
            .WhereIf(input.TemplateId.HasValue, x => x.TemplateId == input.TemplateId.Value);

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                x.Title.Contains(kw) ||
                (x.DocumentNo != null && x.DocumentNo.Contains(kw)));
        }

        var totalCount = await query.CountAsync();
        var sorting = ResolveSorting(input.Sorting);
        var maxCount = Math.Min(input.MaxResultCount, GetDocumentsInput.MaxPageSize);

        var items = await query
            .OrderBy(sorting)
            .Skip(input.SkipCount)
            .Take(maxCount)
            .Select(x => new DocumentDto
            {
                Id = x.Id,
                DocumentNo = x.DocumentNo,
                TemplateId = x.TemplateId,
                TemplateName = x.Template.Name,
                TemplateCode = x.Template.Code,
                TemplateVersionId = x.TemplateVersionId,
                VersionNo = x.TemplateVersion.VersionNo,
                Title = x.Title,
                Status = x.Status,
                CurrentStepName = x.CurrentStepName,
                CreatorUserId = x.CreatorUserId ?? 0,
                CreatorOuId = x.CreatorOuId,
                CreatorOuName = x.CreatorOu.DisplayName,
                SubmitCount = x.SubmitCount,
                SubmittedTime = x.SubmittedTime,
                CompletedTime = x.CompletedTime,
                CreationTime = x.CreationTime,
                RowVersion = x.RowVersion != null ? Convert.ToBase64String(x.RowVersion) : null
            })
            .ToListAsync();

        await PopulateCreatorNamesAsync(items);
        return new PagedResultDto<DocumentDto>(totalCount, items);
    }

    public async Task<DocumentDetailDto> GetDetailAsync(Guid id)
    {
        var query = await BuildScopedDocumentQueryAsync();
        var doc = await query
            .Where(x => x.Id == id)
            .Select(x => new DocumentDetailDto
            {
                Id = x.Id,
                DocumentNo = x.DocumentNo,
                TemplateId = x.TemplateId,
                TemplateName = x.Template.Name,
                TemplateCode = x.Template.Code,
                TemplateVersionId = x.TemplateVersionId,
                VersionNo = x.TemplateVersion.VersionNo,
                Title = x.Title,
                Status = x.Status,
                CurrentStepName = x.CurrentStepName,
                Data = x.Data,
                FormSchema = x.TemplateVersion.FormSchema,
                CreatorUserId = x.CreatorUserId ?? 0,
                CreatorOuId = x.CreatorOuId,
                CreatorOuName = x.CreatorOu.DisplayName,
                SubmitCount = x.SubmitCount,
                SubmittedTime = x.SubmittedTime,
                CompletedTime = x.CompletedTime,
                CreationTime = x.CreationTime,
                RowVersion = x.RowVersion != null ? Convert.ToBase64String(x.RowVersion) : null
            })
            .FirstOrDefaultAsync();

        if (doc == null)
        {
            throw new EntityNotFoundException(typeof(Document), id);
        }

        await PopulateCreatorNamesAsync(new[] { doc });

        var histories = await _historyRepository.GetAll()
            .AsNoTracking()
            .Where(h => h.DocumentId == id)
            .OrderBy(h => h.Id)
            .Select(h => new DocumentHistoryDto
            {
                Id = h.Id,
                Action = h.Action,
                StepName = h.StepName,
                ActorUserId = h.ActorUserId,
                ActorUserName = h.ActorUser != null ? h.ActorUser.UserName : null,
                OnBehalfOfUserId = h.OnBehalfOfUserId,
                OnBehalfOfUserName = h.OnBehalfOfUser != null ? h.OnBehalfOfUser.UserName : null,
                Comment = h.Comment,
                CreationTime = h.CreationTime
            })
            .ToListAsync();

        doc.Histories = histories;

        var tasks = await _taskRepository.GetAll()
            .AsNoTracking()
            .Where(t => t.DocumentId == id)
            .OrderByDescending(t => t.CreationTime)
            .Select(t => new DocumentTaskItemDto
            {
                Id = t.Id,
                StepName = t.StepName,
                ApprovalMode = t.ApprovalMode,
                Status = t.Status,
                CreationTime = t.CreationTime,
                CompletedTime = t.CompletedTime,
                RowVersion = t.RowVersion != null ? Convert.ToBase64String(t.RowVersion) : null,
                AssigneeNames = t.Assignees.Select(a => a.User.UserName).ToList()
            })
            .ToListAsync();

        doc.Tasks = tasks;

        var attachments = await _attachmentRepository.GetAll()
            .AsNoTracking()
            .Where(a => a.DocumentId == id)
            .OrderBy(a => a.CreationTime)
            .Select(a => new DocumentAttachmentDto
            {
                Id = a.Id,
                FileName = a.FileName,
                ContentType = a.ContentType,
                SizeBytes = a.SizeBytes,
                FieldKey = a.FieldKey,
                CreationTime = a.CreationTime
            })
            .ToListAsync();

        doc.Attachments = attachments;

        return doc;
    }

    public async Task<PagedResultDto<PendingTaskDto>> GetMyPendingTasksAsync(PagedResultRequestDto input)
    {
        var currentUserId = AbpSession.GetUserId();
        var query = _assigneeRepository.GetAll()
            .AsNoTracking()
            .Where(a => a.UserId == currentUserId &&
                        a.ActedTime == null &&
                        a.Task.Status == WorkflowTaskStatus.Pending);

        var totalCount = await query.CountAsync();
        var maxCount = Math.Min(input.MaxResultCount, GetDocumentsInput.MaxPageSize);

        var items = await query
            .OrderByDescending(a => a.Task.CreationTime)
            .Skip(input.SkipCount)
            .Take(maxCount)
            .Select(a => new PendingTaskDto
            {
                TaskId = a.TaskId,
                DocumentId = a.Task.DocumentId,
                DocumentNo = a.Task.Document.DocumentNo,
                DocumentTitle = a.Task.Document.Title,
                TemplateName = a.Task.Document.Template.Name,
                StepName = a.Task.StepName,
                CreatorOuName = a.Task.Document.CreatorOu.DisplayName,
                OriginalUserId = a.OriginalUserId,
                OriginalUserName = a.OriginalUser != null ? a.OriginalUser.UserName : null,
                AssignedTime = a.Task.CreationTime,
                TaskRowVersion = a.Task.RowVersion != null ? Convert.ToBase64String(a.Task.RowVersion) : null
            })
            .ToListAsync();

        return new PagedResultDto<PendingTaskDto>(totalCount, items);
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync()
    {
        var currentUserId = AbpSession.GetUserId();
        var scopedDocs = await BuildScopedDocumentQueryAsync();

        var statusCounts = await scopedDocs
            .GroupBy(d => d.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var pendingCount = await _assigneeRepository.GetAll()
            .AsNoTracking()
            .CountAsync(a => a.UserId == currentUserId &&
                             a.ActedTime == null &&
                             a.Task.Status == WorkflowTaskStatus.Pending);

        return new DashboardStatsDto
        {
            TotalDocuments = statusCounts.Sum(x => x.Count),
            DraftCount = statusCounts.FirstOrDefault(x => x.Status == DocumentStatus.Draft)?.Count ?? 0,
            InProgressCount = statusCounts.FirstOrDefault(x => x.Status == DocumentStatus.InProgress)?.Count ?? 0,
            ReturnedCount = statusCounts.FirstOrDefault(x => x.Status == DocumentStatus.Returned)?.Count ?? 0,
            ApprovedCount = statusCounts.FirstOrDefault(x => x.Status == DocumentStatus.Approved)?.Count ?? 0,
            RejectedCount = statusCounts.FirstOrDefault(x => x.Status == DocumentStatus.Rejected)?.Count ?? 0,
            MyPendingTaskCount = pendingCount
        };
    }

    public async Task<ExportResultDto> ExportToExcelAsync(GetDocumentsInput input)
    {
        var query = await BuildScopedDocumentQueryAsync();

        query = query
            .WhereIf(input.Status.HasValue, x => x.Status == input.Status.Value)
            .WhereIf(input.TemplateId.HasValue, x => x.TemplateId == input.TemplateId.Value);

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                x.Title.Contains(kw) ||
                (x.DocumentNo != null && x.DocumentNo.Contains(kw)));
        }

        var sorting = ResolveSorting(input.Sorting);
        var docs = await query
            .OrderBy(sorting)
            .Take(1000)
            .Select(x => new DocumentDto
            {
                Id = x.Id,
                DocumentNo = x.DocumentNo,
                Title = x.Title,
                TemplateId = x.TemplateId,
                TemplateName = x.Template.Name,
                Status = x.Status,
                CreatorOuId = x.CreatorOuId,
                CreatorOuName = x.CreatorOu != null ? x.CreatorOu.DisplayName : null,
                CurrentStepName = x.CurrentStepName,
                CreationTime = x.CreationTime,
                SubmittedTime = x.SubmittedTime,
                CreatorUserId = x.CreatorUserId ?? 0
            })
            .ToListAsync();

        await PopulateCreatorNamesAsync(docs);

        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Danh sách hồ sơ");

        // Tiêu đề các cột
        var headers = new[]
        {
            "Mã hồ sơ", "Tiêu đề", "Loại hồ sơ", "Phòng ban", "Người tạo",
            "Trạng thái", "Bước hiện tại", "Ngày tạo", "Ngày gửi"
        };

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = worksheet.Cell(1, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#F1F5F9");
            cell.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            cell.Style.Border.OutsideBorderColor = XLColor.FromHtml("#CBD5E1");
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
        }

        int row = 2;
        foreach (var doc in docs)
        {
            var statusText = doc.Status switch
            {
                DocumentStatus.Draft => "Bản nháp",
                DocumentStatus.InProgress => "Đang xử lý",
                DocumentStatus.Approved => "Đã duyệt",
                DocumentStatus.Rejected => "Bị từ chối",
                DocumentStatus.Returned => "Bị trả lại",
                DocumentStatus.Cancelled => "Đã hủy",
                _ => doc.Status.ToString()
            };

            worksheet.Cell(row, 1).Value = doc.DocumentNo ?? "-";
            worksheet.Cell(row, 2).Value = doc.Title ?? "-";
            worksheet.Cell(row, 3).Value = doc.TemplateName ?? "-";
            worksheet.Cell(row, 4).Value = doc.CreatorOuName ?? "-";
            worksheet.Cell(row, 5).Value = doc.CreatorUserName ?? "-";
            worksheet.Cell(row, 6).Value = statusText;
            worksheet.Cell(row, 7).Value = doc.CurrentStepName ?? "-";
            worksheet.Cell(row, 8).Value = doc.CreationTime.ToString("yyyy-MM-dd HH:mm");
            worksheet.Cell(row, 9).Value = doc.SubmittedTime?.ToString("yyyy-MM-dd HH:mm") ?? "-";

            for (int col = 1; col <= headers.Length; col++)
            {
                worksheet.Cell(row, col).Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
                worksheet.Cell(row, col).Style.Border.OutsideBorderColor = XLColor.FromHtml("#E2E8F0");
            }

            row++;
        }

        worksheet.Columns().AdjustToContents();

        using var memoryStream = new MemoryStream();
        workbook.SaveAs(memoryStream);
        var bytes = memoryStream.ToArray();

        return new ExportResultDto
        {
            FileName = $"DanhSachHoSo_{Clock.Now:yyyyMMdd_HHmmss}.xlsx",
            ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Base64Content = Convert.ToBase64String(bytes)
        };
    }

    private async Task<IQueryable<Document>> BuildScopedDocumentQueryAsync()
    {
        var currentUserId = AbpSession.GetUserId();
        var canViewAll = await PermissionChecker.IsGrantedAsync(PermissionNames.DocumentFlow_Documents_ViewAll);
        var canViewDept = await PermissionChecker.IsGrantedAsync(PermissionNames.DocumentFlow_Documents_ViewDepartment);

        var myOuCodes = new List<string>();
        if (canViewDept && !canViewAll)
        {
            myOuCodes = await _userOuRepository.GetAll()
                .AsNoTracking()
                .Where(uou => uou.UserId == currentUserId)
                .Join(_ouRepository.GetAll().AsNoTracking(),
                    uou => uou.OrganizationUnitId,
                    ou => ou.Id,
                    (uou, ou) => ou.Code)
                .ToListAsync();
        }

        var assignedDocIds = _assigneeRepository.GetAll()
            .AsNoTracking()
            .Where(a => a.UserId == currentUserId)
            .Select(a => a.Task.DocumentId);

        return _documentRepository.GetAll()
            .AsNoTracking()
            .ApplyDataScope(currentUserId, canViewAll, canViewDept, myOuCodes, assignedDocIds);
    }

    private async Task PopulateCreatorNamesAsync(IReadOnlyCollection<DocumentDto> docs)
    {
        var creatorIds = docs.Select(d => d.CreatorUserId).Where(id => id > 0).Distinct().ToList();
        if (creatorIds.Count == 0) return;

        var users = await UserManager.Users
            .AsNoTracking()
            .Where(u => creatorIds.Contains(u.Id))
            .Select(u => new { u.Id, u.UserName })
            .ToDictionaryAsync(u => u.Id, u => u.UserName);

        foreach (var doc in docs)
        {
            if (users.TryGetValue(doc.CreatorUserId, out var name))
            {
                doc.CreatorUserName = name;
            }
        }
    }

    private static string ResolveSorting(string sorting)
    {
        if (sorting.IsNullOrWhiteSpace())
        {
            return "CreationTime DESC";
        }

        var parts = sorting.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var columnKey = parts[0];
        if (!AllowedSortColumns.TryGetValue(columnKey, out var mappedColumn))
        {
            throw new UserFriendlyException($"Cột sắp xếp '{columnKey}' không hợp lệ.");
        }

        var direction = parts.Length > 1 && parts[1].Equals("ASC", StringComparison.OrdinalIgnoreCase)
            ? "ASC"
            : "DESC";

        return $"{mappedColumn} {direction}";
    }

    private static string EscapeCsv(string value)
    {
        if (string.IsNullOrEmpty(value)) return "\"\"";
        return $"\"{value.Replace("\"", "\"\"")}\"";
    }
}
