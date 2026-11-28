using System;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using DocumentFlow.Authorization;
using DocumentFlow.Documents.Dto;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DocumentFlow.Documents;

/// <summary>
/// Facade Service hợp nhất Query và Command cho Document Module.
/// Đảm bảo tương thích ngược 100% với Dynamic Web API routes (/api/services/app/Document/*)
/// và tất cả các Unit Test hiện có mà không làm thay đổi API contract.
/// </summary>
[AbpAuthorize(PermissionNames.DocumentFlow_Documents)]
public class DocumentAppService : DocumentFlowAppServiceBase, IDocumentAppService
{
    private readonly IDocumentQueryAppService _queryAppService;
    private readonly IDocumentCommandAppService _commandAppService;

    public IHttpContextAccessor HttpContextAccessor
    {
        get => (_commandAppService as DocumentCommandAppService)?.HttpContextAccessor;
        set
        {
            if (_commandAppService is DocumentCommandAppService cmd)
            {
                cmd.HttpContextAccessor = value;
            }
        }
    }

    public DocumentAppService(
        IDocumentQueryAppService queryAppService,
        IDocumentCommandAppService commandAppService)
    {
        _queryAppService = queryAppService;
        _commandAppService = commandAppService;
    }

    // --- CQRS Queries (Đọc / Tra cứu) ---

    public Task<PagedResultDto<DocumentDto>> GetListAsync(GetDocumentsInput input)
        => _queryAppService.GetListAsync(input);

    public Task<DocumentDetailDto> GetDetailAsync(Guid id)
        => _queryAppService.GetDetailAsync(id);

    public Task<PagedResultDto<PendingTaskDto>> GetMyPendingTasksAsync(PagedResultRequestDto input)
        => _queryAppService.GetMyPendingTasksAsync(input);

    public Task<DashboardStatsDto> GetDashboardStatsAsync()
        => _queryAppService.GetDashboardStatsAsync();

    [HttpPost]
    public Task<ExportResultDto> ExportToExcelAsync(GetDocumentsInput input)
        => _queryAppService.ExportToExcelAsync(input);

    // --- CQRS Commands (Ghi / Quy trình) ---

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public Task<DocumentDto> CreateAsync(CreateDocumentInput input)
        => _commandAppService.CreateAsync(input);

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public Task<DocumentDto> UpdateAsync(UpdateDocumentInput input)
        => _commandAppService.UpdateAsync(input);

    [AbpAuthorize(PermissionNames.DocumentFlow_Documents_Create)]
    public Task<DocumentDto> SubmitAsync(SubmitDocumentInput input)
        => _commandAppService.SubmitAsync(input);

    public Task<DocumentDto> ApproveTaskAsync(ActOnTaskInput input)
        => _commandAppService.ApproveTaskAsync(input);

    public Task<DocumentDto> ReturnTaskAsync(ActOnTaskInput input)
        => _commandAppService.ReturnTaskAsync(input);

    public Task<DocumentDto> RejectTaskAsync(ActOnTaskInput input)
        => _commandAppService.RejectTaskAsync(input);
}
