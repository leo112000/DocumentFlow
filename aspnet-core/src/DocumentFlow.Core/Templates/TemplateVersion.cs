using System;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.UI;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Templates;

/// <summary>
/// Phiên bản bất biến của biểu mẫu và quy trình phê duyệt.
/// </summary>
public class TemplateVersion : FullAuditedEntity<Guid>, IMayHaveTenant
{
    public const int MaxChangeNoteLength = 1000;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public Guid TemplateId { get; private set; }

    public DocumentTemplate Template { get; private set; }

    public int VersionNo { get; private set; }

    public TemplateVersionStatus Status { get; private set; }

    public string FormSchema { get; private set; }

    public string WorkflowDefinition { get; private set; }

    public string ChangeNote { get; private set; }

    public DateTime? PublishedTime { get; private set; }

    public long? PublisherUserId { get; private set; }

    public User PublisherUser { get; private set; }

    public byte[] RowVersion { get; private set; }

    private TemplateVersion()
    {
    }

    public TemplateVersion(
        Guid id,
        Guid templateId,
        int versionNo,
        string formSchema = "{}",
        string workflowDefinition = "{}",
        string changeNote = null,
        int? tenantId = null)
    {
        if (versionNo <= 0)
        {
            throw new UserFriendlyException("Số phiên bản phải lớn hơn 0.");
        }

        Id = id;

        TemplateId = templateId;
        VersionNo = versionNo;
        Status = TemplateVersionStatus.Draft;
        FormSchema = string.IsNullOrWhiteSpace(formSchema) ? "{}" : formSchema;
        WorkflowDefinition = string.IsNullOrWhiteSpace(workflowDefinition) ? "{}" : workflowDefinition;
        ChangeNote = changeNote;
        TenantId = tenantId;
    }

    public void EnsureEditable()
    {
        if (Status != TemplateVersionStatus.Draft)
        {
            throw new UserFriendlyException("Không được chỉnh sửa nội dung của phiên bản đã phát hành hoặc lưu trữ.");
        }
    }

    public void UpdateSchema(string formSchema, string workflowDefinition, string changeNote = null)
    {
        EnsureEditable();

        FormSchema = string.IsNullOrWhiteSpace(formSchema) ? "{}" : formSchema;
        WorkflowDefinition = string.IsNullOrWhiteSpace(workflowDefinition) ? "{}" : workflowDefinition;

        if (changeNote != null)
        {
            ChangeNote = changeNote;
        }
    }

    public void Publish(long publisherUserId, DateTime publishedTime)
    {
        EnsureEditable();

        if (publisherUserId <= 0)
        {
            throw new UserFriendlyException("Người phát hành không hợp lệ.");
        }

        Status = TemplateVersionStatus.Published;
        PublisherUserId = publisherUserId;
        PublishedTime = publishedTime;
    }

    public void Archive()
    {
        Status = TemplateVersionStatus.Archived;
    }
}
