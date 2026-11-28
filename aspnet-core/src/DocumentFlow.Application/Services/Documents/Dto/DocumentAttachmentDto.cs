using System;
using Abp.Application.Services.Dto;

namespace DocumentFlow.Documents.Dto;

public class DocumentAttachmentDto : EntityDto<Guid>
{
    public string FileName { get; set; }
    public string ContentType { get; set; }
    public long SizeBytes { get; set; }
    public string FieldKey { get; set; }
    public DateTime CreationTime { get; set; }
}
