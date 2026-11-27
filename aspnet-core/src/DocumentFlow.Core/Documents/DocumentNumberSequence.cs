using System;
using Abp.Domain.Entities;
using DocumentFlow.Templates;

namespace DocumentFlow.Documents;

/// <summary>
/// Quản lý dãy số sinh tự động cho số hiệu hồ sơ an toàn khi thực thi đồng thời.
/// Khóa chính kết hợp: (TemplateId, Year).
/// </summary>
public class DocumentNumberSequence : Entity
{
    public Guid TemplateId { get; private set; }

    public DocumentTemplate Template { get; private set; }

    public int Year { get; private set; }

    public int LastNumber { get; private set; }

    private DocumentNumberSequence()
    {
    }

    public DocumentNumberSequence(Guid templateId, int year, int lastNumber = 0)
    {
        TemplateId = templateId;
        Year = year;
        LastNumber = lastNumber;
    }

    public int NextNumber()
    {
        LastNumber++;
        return LastNumber;
    }
}
