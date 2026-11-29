using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Abp.Application.Services.Dto;

namespace DocumentFlow.Templates.Dto;

public class DocumentTemplateDto : EntityDto<Guid>
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string Description { get; set; }
    public bool IsActive { get; set; }
    public Guid? CurrentPublishedVersionId { get; set; }
    public int? CurrentVersionNo { get; set; }
    public Guid? DraftVersionId { get; set; }
    public int? DraftVersionNo { get; set; }
    public DateTime CreationTime { get; set; }
}

public class TemplateVersionDto : EntityDto<Guid>
{
    public Guid TemplateId { get; set; }
    public int VersionNo { get; set; }
    public TemplateVersionStatus Status { get; set; }
    public string FormSchema { get; set; }
    public string WorkflowDefinition { get; set; }
    public string ChangeNote { get; set; }
    public DateTime? PublishedTime { get; set; }
    public DateTime CreationTime { get; set; }
}

public class DocumentTemplateDetailDto : DocumentTemplateDto
{
    public List<TemplateVersionDto> Versions { get; set; } = new();
}

public class GetDocumentTemplatesInput : PagedAndSortedResultRequestDto
{
    public const int MaxPageSize = 100;

    public string Keyword { get; set; }
    public bool? IsActive { get; set; }
}

public class CreateDocumentTemplateInput
{
    [Required(ErrorMessage = "Mã loại hồ sơ không được để trống.")]
    [StringLength(DocumentTemplate.MaxCodeLength)]
    public string Code { get; set; }

    [Required(ErrorMessage = "Tên loại hồ sơ không được để trống.")]
    [StringLength(DocumentTemplate.MaxNameLength)]
    public string Name { get; set; }

    [StringLength(DocumentTemplate.MaxDescriptionLength)]
    public string Description { get; set; }
}

public class UpdateDocumentTemplateInput : EntityDto<Guid>
{
    [Required(ErrorMessage = "Tên loại hồ sơ không được để trống.")]
    [StringLength(DocumentTemplate.MaxNameLength)]
    public string Name { get; set; }

    [StringLength(DocumentTemplate.MaxDescriptionLength)]
    public string Description { get; set; }

    public bool IsActive { get; set; }
}

public class SaveTemplateDraftInput
{
    [Required]
    public Guid VersionId { get; set; }

    [Required]
    public string FormSchema { get; set; }

    public string WorkflowDefinition { get; set; }

    [StringLength(TemplateVersion.MaxChangeNoteLength)]
    public string ChangeNote { get; set; }
}

public class PublishTemplateVersionInput
{
    [Required]
    public Guid VersionId { get; set; }

    [StringLength(TemplateVersion.MaxChangeNoteLength)]
    public string ChangeNote { get; set; }
}

public class CreateNewDraftInput
{
    [Required]
    public Guid TemplateId { get; set; }

    public Guid? SourceVersionId { get; set; }

    public CreateNewDraftInput() { }

    public CreateNewDraftInput(Guid templateId, Guid? sourceVersionId = null)
    {
        TemplateId = templateId;
        SourceVersionId = sourceVersionId;
    }

    public static implicit operator CreateNewDraftInput(Guid templateId) => new(templateId);
}

public class WorkflowUserLookupDto
{
    public long Id { get; set; }
    public string UserName { get; set; }
    public string FullName { get; set; }
}

public class WorkflowRoleLookupDto
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string DisplayName { get; set; }
}

public class WorkflowOuLookupDto
{
    public long Id { get; set; }
    public string DisplayName { get; set; }
}

public class WorkflowAssigneeLookupsDto
{
    public List<WorkflowUserLookupDto> Users { get; set; } = new();
    public List<WorkflowRoleLookupDto> Roles { get; set; } = new();
    public List<WorkflowOuLookupDto> OrganizationUnits { get; set; } = new();
}
