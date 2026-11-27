using System;
using System.Collections.Generic;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.Organizations;
using Abp.UI;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Templates;

namespace DocumentFlow.Documents;

/// <summary>
/// Hồ sơ đề xuất/yêu cầu được tạo từ một biểu mẫu loại hồ sơ.
/// </summary>
public class Document : FullAuditedAggregateRoot<Guid>, IMayHaveTenant
{
    public const int MaxDocumentNoLength = 30;
    public const int MaxTitleLength = 500;
    public const int MaxCurrentStepNameLength = 256;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public string DocumentNo { get; private set; }

    public Guid TemplateId { get; private set; }

    public DocumentTemplate Template { get; private set; }

    public Guid TemplateVersionId { get; private set; }

    public TemplateVersion TemplateVersion { get; private set; }

    public string Title { get; private set; }

    public DocumentStatus Status { get; private set; }

    public string Data { get; private set; }

    public long CreatorOuId { get; private set; }

    public OrganizationUnit CreatorOu { get; private set; }

    public string CurrentStepName { get; private set; }

    public int SubmitCount { get; private set; }

    public DateTime? SubmittedTime { get; private set; }

    public DateTime? CompletedTime { get; private set; }

    public byte[] RowVersion { get; private set; }

    public ICollection<DocumentFieldValue> FieldValues { get; private set; }

    public ICollection<DocumentAttachment> Attachments { get; private set; }

    public ICollection<DocumentHistory> Histories { get; private set; }

    private Document()
    {
        FieldValues = new List<DocumentFieldValue>();
        Attachments = new List<DocumentAttachment>();
        Histories = new List<DocumentHistory>();
    }

    public Document(
        Guid id,
        Guid templateId,
        Guid templateVersionId,
        string title,
        long creatorOuId,
        string data = "{}",
        int? tenantId = null)
    {
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new UserFriendlyException("Tiêu đề hồ sơ không được để trống.");
        }

        if (creatorOuId <= 0)
        {
            throw new UserFriendlyException("Phòng ban khởi tạo không hợp lệ.");
        }

        Id = id;

        TemplateId = templateId;
        TemplateVersionId = templateVersionId;
        Title = title.Trim();
        CreatorOuId = creatorOuId;
        Data = string.IsNullOrWhiteSpace(data) ? "{}" : data;
        Status = DocumentStatus.Draft;
        TenantId = tenantId;
        SubmitCount = 0;
        FieldValues = new List<DocumentFieldValue>();
        Attachments = new List<DocumentAttachment>();
        Histories = new List<DocumentHistory>();
    }

    public void UpdateDraft(string title, string data, long? creatorOuId = null)
    {
        if (Status != DocumentStatus.Draft && Status != DocumentStatus.Returned)
        {
            throw new UserFriendlyException("Chỉ được chỉnh sửa khi hồ sơ ở trạng thái Nháp hoặc Bị trả lại.");
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            throw new UserFriendlyException("Tiêu đề hồ sơ không được để trống.");
        }

        if (creatorOuId.HasValue && creatorOuId.Value != CreatorOuId)
        {
            if (Status != DocumentStatus.Draft)
            {
                throw new UserFriendlyException("Chỉ được thay đổi phòng ban khi hồ sơ ở trạng thái Nháp.");
            }

            if (creatorOuId.Value <= 0)
            {
                throw new UserFriendlyException("Phòng ban khởi tạo không hợp lệ.");
            }

            CreatorOuId = creatorOuId.Value;
        }

        Title = title.Trim();
        Data = string.IsNullOrWhiteSpace(data) ? "{}" : data;
    }

    public void MarkSubmitted(string documentNo, Guid publishedVersionId, string currentStepName, DateTime submittedTime)
    {
        if (Status != DocumentStatus.Draft && Status != DocumentStatus.Returned)
        {
            throw new UserFriendlyException("Chỉ có thể gửi hồ sơ đang Nháp hoặc Bị trả lại.");
        }

        if (string.IsNullOrWhiteSpace(DocumentNo))
        {
            DocumentNo = documentNo;
        }

        TemplateVersionId = publishedVersionId;
        Status = DocumentStatus.InProgress;
        CurrentStepName = currentStepName;
        SubmittedTime = submittedTime;
        SubmitCount++;
    }

    public void TransitionStatus(DocumentStatus newStatus, string stepName = null, DateTime? completedTime = null)
    {
        Status = newStatus;
        CurrentStepName = stepName;

        if (completedTime.HasValue)
        {
            CompletedTime = completedTime.Value;
        }
    }
}
