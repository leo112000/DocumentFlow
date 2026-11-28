using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using Abp.Organizations;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Organizations;

/// <summary>
/// Đại diện cho vai trò/chức danh của một người dùng trong một phòng ban cụ thể.
/// Cho phép 1 người thuộc nhiều phòng ban với chức danh khác nhau
/// (ví dụ: Trưởng phòng ở phòng CNTT, nhưng chỉ là Thành viên ở Ban Chuyển Đổi Số).
/// </summary>
public class OrganizationUnitUserRole : CreationAuditedEntity<long>, IMayHaveTenant
{
    public int? TenantId { get; set; }
    public long OrganizationUnitId { get; private set; }
    public long UserId { get; private set; }
    public int RoleId { get; private set; }

    public virtual OrganizationUnit OrganizationUnit { get; protected set; }
    public virtual User User { get; protected set; }
    public virtual Role Role { get; protected set; }

    protected OrganizationUnitUserRole()
    {
    }

    public OrganizationUnitUserRole(int? tenantId, long organizationUnitId, long userId, int roleId)
    {
        TenantId = tenantId;
        OrganizationUnitId = organizationUnitId;
        UserId = userId;
        RoleId = roleId;
    }
}
