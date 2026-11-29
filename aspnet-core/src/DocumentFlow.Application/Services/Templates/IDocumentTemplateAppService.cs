using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.Templates.Dto;

namespace DocumentFlow.Templates;

public interface IDocumentTemplateAppService : IApplicationService
{
    Task<PagedResultDto<DocumentTemplateDto>> GetListAsync(GetDocumentTemplatesInput input);
    Task<DocumentTemplateDetailDto> GetAsync(Guid id);
    Task<TemplateVersionDto> GetVersionAsync(Guid versionId);
    Task<DocumentTemplateDto> CreateAsync(CreateDocumentTemplateInput input);
    Task<DocumentTemplateDto> UpdateAsync(UpdateDocumentTemplateInput input);
    Task DeleteAsync(Guid id);
    Task<TemplateVersionDto> SaveDraftAsync(SaveTemplateDraftInput input);
    Task<TemplateVersionDto> PublishVersionAsync(PublishTemplateVersionInput input);
    Task<TemplateVersionDto> CreateNewDraftAsync(CreateNewDraftInput input);
    Task<WorkflowAssigneeLookupsDto> GetWorkflowAssigneeLookupsAsync();
}
