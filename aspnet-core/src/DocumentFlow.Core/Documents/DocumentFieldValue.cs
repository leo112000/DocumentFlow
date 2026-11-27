using System;
using Abp.Domain.Entities;

namespace DocumentFlow.Documents;

/// <summary>
/// Lưu giá trị các trường được cấu hình indexed=true trong schema để tối ưu hoá tìm kiếm/lọc.
/// </summary>
public class DocumentFieldValue : Entity<long>
{
    public const int MaxFieldKeyLength = 100;
    public const int MaxTextValueLength = 450;

    public Guid DocumentId { get; private set; }

    public Document Document { get; private set; }

    public string FieldKey { get; private set; }

    public decimal? NumberValue { get; private set; }

    public DateTime? DateValue { get; private set; }

    public string TextValue { get; private set; }

    private DocumentFieldValue()
    {
    }

    public DocumentFieldValue(
        Guid documentId,
        string fieldKey,
        decimal? numberValue = null,
        DateTime? dateValue = null,
        string textValue = null)
    {
        DocumentId = documentId;
        FieldKey = fieldKey;
        NumberValue = numberValue;
        DateValue = dateValue;
        TextValue = textValue;
    }

    public void UpdateValue(decimal? numberValue, DateTime? dateValue, string textValue)
    {
        NumberValue = numberValue;
        DateValue = dateValue;
        TextValue = textValue;
    }
}
