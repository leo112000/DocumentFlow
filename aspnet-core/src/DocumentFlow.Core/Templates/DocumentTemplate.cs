using System;
using System.Collections.Generic;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.UI;

namespace DocumentFlow.Templates;

/// <summary>
/// Định nghĩa một loại hồ sơ biểu mẫu trong hệ thống (vd: Đề nghị mua sắm, Xin nghỉ phép).
/// </summary>
public class DocumentTemplate : FullAuditedAggregateRoot<Guid>, IMayHaveTenant
{
    public const int MaxCodeLength = 50;
    public const int MaxNameLength = 256;
    public const int MaxDescriptionLength = 1000;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public string Code { get; private set; }

    public string Name { get; private set; }

    public string Description { get; private set; }

    public bool IsActive { get; private set; }

    public Guid? CurrentPublishedVersionId { get; private set; }

    public TemplateVersion CurrentPublishedVersion { get; private set; }

    public ICollection<TemplateVersion> Versions { get; private set; }

    private DocumentTemplate()
    {
        Versions = new List<TemplateVersion>();
    }

    public DocumentTemplate(Guid id, string code, string name, string description = null, int? tenantId = null)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            throw new UserFriendlyException("Mã loại hồ sơ không được để trống.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new UserFriendlyException("Tên loại hồ sơ không được để trống.");
        }

        Id = id;

        Code = code.Trim().ToUpperInvariant();
        Name = name.Trim();
        Description = description?.Trim();
        TenantId = tenantId;
        IsActive = true;
        Versions = new List<TemplateVersion>();
    }

    public void UpdateInfo(string name, string description)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new UserFriendlyException("Tên loại hồ sơ không được để trống.");
        }

        Name = name.Trim();
        Description = description?.Trim();
    }

    public void SetPublishedVersion(Guid versionId)
    {
        CurrentPublishedVersionId = versionId;
    }

    public void Activate()
    {
        IsActive = true;
    }

    public void Deactivate()
    {
        IsActive = false;
    }
}
