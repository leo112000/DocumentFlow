using System;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.UI;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Delegations;

/// <summary>
/// Ủy quyền xử lý hồ sơ từ một người dùng sang người dùng khác trong khoảng thời gian xác định.
/// </summary>
public class Delegation : FullAuditedAggregateRoot<Guid>, IMayHaveTenant
{
    public const int MaxReasonLength = 500;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public long FromUserId { get; private set; }

    public long ToUserId { get; private set; }

    public DateTime StartDate { get; private set; }

    public DateTime EndDate { get; private set; }

    public Guid? TemplateId { get; private set; }

    public string Reason { get; private set; }

    public bool IsActive { get; private set; }

    public User FromUser { get; private set; }

    public User ToUser { get; private set; }

    public Templates.DocumentTemplate Template { get; private set; }

    // Parameterless constructor required by EF Core
    private Delegation()
    {
    }

    public Delegation(
        Guid id,
        int? tenantId,
        long fromUserId,
        long toUserId,
        DateTime startDate,
        DateTime endDate,
        string reason = null,
        Guid? templateId = null)
    {
        if (fromUserId <= 0 || toUserId <= 0)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.InvalidUser,
                "Người ủy quyền và người được ủy quyền không hợp lệ.");
        }

        if (fromUserId == toUserId)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.SelfDelegationNotAllowed,
                "Không thể tự ủy quyền cho chính mình.");
        }

        if (endDate <= startDate)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.InvalidDateRange,
                "Thời gian kết thúc phải lớn hơn thời gian bắt đầu.");
        }

        if (!string.IsNullOrWhiteSpace(reason) && reason.Trim().Length > MaxReasonLength)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.ReasonTooLong,
                $"Lý do ủy quyền không được vượt quá {MaxReasonLength} ký tự.");
        }

        Id = id;
        TenantId = tenantId;
        FromUserId = fromUserId;
        ToUserId = toUserId;
        StartDate = startDate;
        EndDate = endDate;
        Reason = reason?.Trim();
        TemplateId = templateId;
        IsActive = true;
    }

    public void Deactivate()
    {
        if (!IsActive)
        {
            throw new UserFriendlyException(
                DelegationErrorCodes.AlreadyInactive,
                "Ủy quyền này đã được hủy kích hoạt trước đó.");
        }

        IsActive = false;
    }

    public bool IsEffectiveAt(DateTime at)
    {
        return IsActive && at >= StartDate && at <= EndDate;
    }
}

public static class DelegationErrorCodes
{
    public const int InvalidUser = 1001;
    public const int SelfDelegationNotAllowed = 1002;
    public const int InvalidDateRange = 1003;
    public const int ReasonTooLong = 1004;
    public const int AlreadyInactive = 1005;
    public const int ForbiddenOperation = 1006;
}
