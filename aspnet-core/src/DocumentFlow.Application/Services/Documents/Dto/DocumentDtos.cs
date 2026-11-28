using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Abp.Application.Services.Dto;
using DocumentFlow.Workflows;

namespace DocumentFlow.Documents.Dto;

public class DocumentDto : EntityDto<Guid>
{
    public string DocumentNo { get; set; }
    public Guid TemplateId { get; set; }
    public string TemplateName { get; set; }
    public string TemplateCode { get; set; }
    public Guid TemplateVersionId { get; set; }
    public int VersionNo { get; set; }
    public string Title { get; set; }
    public DocumentStatus Status { get; set; }
    public string CurrentStepName { get; set; }
    public long CreatorUserId { get; set; }
    public string CreatorUserName { get; set; }
    public long CreatorOuId { get; set; }
    public string CreatorOuName { get; set; }
    public int SubmitCount { get; set; }
    public DateTime? SubmittedTime { get; set; }
    public DateTime? CompletedTime { get; set; }
    public DateTime CreationTime { get; set; }
    public string RowVersion { get; set; }
}

public class DocumentHistoryDto : EntityDto<long>
{
    public DocumentHistoryAction Action { get; set; }
    public string StepName { get; set; }
    public long? ActorUserId { get; set; }
    public string ActorUserName { get; set; }
    public long? OnBehalfOfUserId { get; set; }
    public string OnBehalfOfUserName { get; set; }
    public string Comment { get; set; }
    public DateTime CreationTime { get; set; }
}

public class DocumentTaskItemDto : EntityDto<Guid>
{
    public string StepName { get; set; }
    public ApprovalMode ApprovalMode { get; set; }
    public WorkflowTaskStatus Status { get; set; }
    public DateTime CreationTime { get; set; }
    public DateTime? CompletedTime { get; set; }
    public string RowVersion { get; set; }
    public List<string> AssigneeNames { get; set; } = new();
}

public class DocumentDetailDto : DocumentDto
{
    public string Data { get; set; }
    public string FormSchema { get; set; }
    public List<DocumentHistoryDto> Histories { get; set; } = new();
    public List<DocumentTaskItemDto> Tasks { get; set; } = new();
    public List<DocumentAttachmentDto> Attachments { get; set; } = new();
}

public class PendingTaskDto
{
    public Guid TaskId { get; set; }
    public Guid DocumentId { get; set; }
    public string DocumentNo { get; set; }
    public string DocumentTitle { get; set; }
    public string TemplateName { get; set; }
    public string StepName { get; set; }
    public string CreatorUserName { get; set; }
    public string CreatorOuName { get; set; }
    public long? OriginalUserId { get; set; }
    public string OriginalUserName { get; set; }
    public DateTime AssignedTime { get; set; }
    public string TaskRowVersion { get; set; }
}

public class GetDocumentsInput : PagedAndSortedResultRequestDto
{
    public const int MaxPageSize = 100;

    public string Keyword { get; set; }
    public DocumentStatus? Status { get; set; }
    public Guid? TemplateId { get; set; }
}

public class CreateDocumentInput
{
    [Required]
    public Guid TemplateId { get; set; }

    [Required(ErrorMessage = "Tiêu đề hồ sơ không được để trống.")]
    [StringLength(Document.MaxTitleLength)]
    public string Title { get; set; }

    [Required]
    public long CreatorOuId { get; set; }

    public string Data { get; set; }

    public List<Guid> AttachmentIds { get; set; } = new();
}

public class UpdateDocumentInput : EntityDto<Guid>
{
    [Required(ErrorMessage = "Tiêu đề hồ sơ không được để trống.")]
    [StringLength(Document.MaxTitleLength)]
    public string Title { get; set; }

    public long? CreatorOuId { get; set; }

    public string Data { get; set; }

    public string RowVersion { get; set; }

    public List<Guid> AttachmentIds { get; set; } = new();
}

public class SubmitDocumentInput
{
    [Required]
    public Guid DocumentId { get; set; }

    public string RowVersion { get; set; }
}

public class ActOnTaskInput
{
    [Required]
    public Guid TaskId { get; set; }

    [StringLength(WorkflowTaskAssignee.MaxCommentLength)]
    public string Comment { get; set; }

    public string RowVersion { get; set; }
}

public class DashboardStatsDto
{
    public int TotalDocuments { get; set; }
    public int DraftCount { get; set; }
    public int InProgressCount { get; set; }
    public int ReturnedCount { get; set; }
    public int ApprovedCount { get; set; }
    public int RejectedCount { get; set; }
    public int MyPendingTaskCount { get; set; }
}
