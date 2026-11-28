using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.Documents.Dto;

namespace DocumentFlow.Documents;

/// <summary>
/// Service chuyên trách đọc và tra cứu hồ sơ (CQRS Query Service).
/// Tất cả truy vấn đều tuân thủ DocumentDataScope và sử dụng AsNoTracking.
/// </summary>
public interface IDocumentQueryAppService : IApplicationService
{
    Task<PagedResultDto<DocumentDto>> GetListAsync(GetDocumentsInput input);
    Task<DocumentDetailDto> GetDetailAsync(Guid id);
    Task<PagedResultDto<PendingTaskDto>> GetMyPendingTasksAsync(PagedResultRequestDto input);
    Task<DashboardStatsDto> GetDashboardStatsAsync();
    Task<ExportResultDto> ExportToExcelAsync(GetDocumentsInput input);
}
