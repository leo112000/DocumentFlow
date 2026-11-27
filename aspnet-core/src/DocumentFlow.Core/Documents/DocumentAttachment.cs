using System;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.UI;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Documents;

/// <summary>
/// Quản lý tệp đính kèm liên kết với hồ sơ hoặc trường dữ liệu của hồ sơ.
/// </summary>
public class DocumentAttachment : CreationAuditedEntity<Guid>, ISoftDelete, IMayHaveTenant
{
    public const int MaxFieldKeyLength = 100;
    public const int MaxColumnKeyLength = 100;
    public const int MaxFileNameLength = 260;
    public const int MaxContentTypeLength = 128;
    public const int MaxStoragePathLength = 500;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public Guid? DocumentId { get; private set; }

    public Document Document { get; private set; }

    public string FieldKey { get; private set; }

    public int? RowIndex { get; private set; }

    public string ColumnKey { get; private set; }

    public string FileName { get; private set; }

    public string ContentType { get; private set; }

    public long SizeBytes { get; private set; }

    public string StoragePath { get; private set; }

    public bool IsDeleted { get; set; }

    public User CreatorUser { get; private set; }

    private DocumentAttachment()
    {
    }

    public DocumentAttachment(
        Guid id,
        string fileName,
        string contentType,
        long sizeBytes,
        string storagePath,
        Guid? documentId = null,
        string fieldKey = null,
        int? rowIndex = null,
        string columnKey = null,
        int? tenantId = null)
    {
        if (string.IsNullOrWhiteSpace(fileName))
        {
            throw new UserFriendlyException("Tên tệp tin không được để trống.");
        }

        if (sizeBytes <= 0)
        {
            throw new UserFriendlyException("Kích thước tệp tin phải lớn hơn 0.");
        }

        Id = id;

        FileName = fileName;
        ContentType = contentType ?? "application/octet-stream";
        SizeBytes = sizeBytes;
        StoragePath = storagePath;
        DocumentId = documentId;
        FieldKey = fieldKey;
        RowIndex = rowIndex;
        ColumnKey = columnKey;
        TenantId = tenantId;
    }

    public void LinkToDocument(Guid documentId, string fieldKey = null, int? rowIndex = null, string columnKey = null)
    {
        DocumentId = documentId;
        FieldKey = fieldKey;
        RowIndex = rowIndex;
        ColumnKey = columnKey;
    }
}
