using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.Documents.Dto;

namespace DocumentFlow.Documents;

public interface IDocumentAppService : IApplicationService
{
    Task<PagedResultDto<DocumentDto>> GetListAsync(GetDocumentsInput input);
    Task<DocumentDetailDto> GetDetailAsync(Guid id);
    Task<DocumentDto> CreateAsync(CreateDocumentInput input);
    Task<DocumentDto> UpdateAsync(UpdateDocumentInput input);
    Task<DocumentDto> SubmitAsync(SubmitDocumentInput input);
    Task<PagedResultDto<PendingTaskDto>> GetMyPendingTasksAsync(PagedResultRequestDto input);
    Task<DocumentDto> ApproveTaskAsync(ActOnTaskInput input);
    Task<DocumentDto> ReturnTaskAsync(ActOnTaskInput input);
    Task<DocumentDto> RejectTaskAsync(ActOnTaskInput input);
    Task<DashboardStatsDto> GetDashboardStatsAsync();
}
