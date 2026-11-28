using System;
using System.Collections.Generic;
using System.Linq;
using Abp.Authorization.Roles;
using Abp.Authorization.Users;
using Abp.Organizations;
using DocumentFlow.Authorization;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Organizations;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DocumentFlow.EntityFrameworkCore.Seed.Tenants;

/// <summary>
/// Tạo dữ liệu mẫu thực tế cho phòng ban (OrganizationUnits), vai trò/quyền (Roles/Permissions)
/// và tài khoản người dùng (Users) của tenant mặc định.
/// Thiết kế idempotent: chạy lại nhiều lần không tạo trùng bản ghi.
/// </summary>
public class TenantSampleOrgAndUserBuilder
{
    private readonly DocumentFlowDbContext _context;
    private readonly int _tenantId;

    public TenantSampleOrgAndUserBuilder(DocumentFlowDbContext context, int tenantId)
    {
        _context = context;
        _tenantId = tenantId;
    }

    public void Create()
    {
        var orgUnits = CreateOrganizationUnits();
        var roles = CreateRolesAndPermissions();
        CreateUsers(orgUnits, roles);
        AssignRolesToOrganizationUnits(orgUnits, roles);
        AssignMemberRolesToOrganizationUnits(orgUnits, roles);
    }

    private Dictionary<string, OrganizationUnit> CreateOrganizationUnits()
    {
        var result = new Dictionary<string, OrganizationUnit>();

        OrganizationUnit EnsureOu(string key, string displayName, string code, long? parentId = null)
        {
            var existing = _context.OrganizationUnits
                .IgnoreQueryFilters()
                .FirstOrDefault(o => o.TenantId == _tenantId && o.DisplayName == displayName && o.ParentId == parentId);

            if (existing == null)
            {
                existing = new OrganizationUnit(_tenantId, displayName, parentId)
                {
                    Code = code
                };
                _context.OrganizationUnits.Add(existing);
                _context.SaveChanges();
            }

            result[key] = existing;
            return existing;
        }

        EnsureOu("BGD", "Ban Giám Đốc", "00001");
        EnsureOu("HCNS", "Phòng Hành Chính - Nhân Sự", "00002");
        EnsureOu("TCKT", "Phòng Tài Chính - Kế Toán", "00003");
        var cntt = EnsureOu("CNTT", "Phòng Công Nghệ Thông Tin", "00004");
        EnsureOu("DEV", "Nhóm Phát Triển Phần Mềm", "00004.00001", cntt.Id);
        EnsureOu("KD", "Phòng Kinh Doanh", "00005");

        return result;
    }

    private Dictionary<string, Role> CreateRolesAndPermissions()
    {
        var roleDefinitions = new (string Name, string DisplayName, bool IsDefault, string[] Permissions)[]
        {
            (
                "Employee",
                "Nhân viên",
                true,
                new[]
                {
                    PermissionNames.DocumentFlow_Documents,
                    PermissionNames.DocumentFlow_Documents_Create,
                    PermissionNames.DocumentFlow_Delegations,
                    PermissionNames.DocumentFlow_Delegations_Manage
                }
            ),
            (
                "DepartmentManager",
                "Trưởng phòng",
                false,
                new[]
                {
                    PermissionNames.DocumentFlow_Documents,
                    PermissionNames.DocumentFlow_Documents_Create,
                    PermissionNames.DocumentFlow_Documents_ViewDepartment,
                    PermissionNames.DocumentFlow_Delegations,
                    PermissionNames.DocumentFlow_Delegations_Manage,
                    PermissionNames.Pages_OrganizationUnits
                }
            ),
            (
                "Accountant",
                "Kế toán",
                false,
                new[]
                {
                    PermissionNames.DocumentFlow_Documents,
                    PermissionNames.DocumentFlow_Documents_Create,
                    PermissionNames.DocumentFlow_Documents_ViewAll,
                    PermissionNames.DocumentFlow_Delegations,
                    PermissionNames.DocumentFlow_Delegations_Manage
                }
            ),
            (
                "Director",
                "Giám đốc",
                false,
                new[]
                {
                    PermissionNames.DocumentFlow_Documents,
                    PermissionNames.DocumentFlow_Documents_Create,
                    PermissionNames.DocumentFlow_Documents_ViewAll,
                    PermissionNames.DocumentFlow_Templates,
                    PermissionNames.DocumentFlow_Templates_Manage,
                    PermissionNames.DocumentFlow_Delegations,
                    PermissionNames.DocumentFlow_Delegations_Manage,
                    PermissionNames.DocumentFlow_Delegations_ManageAll,
                    PermissionNames.Pages_OrganizationUnits
                }
            )
        };

        var result = new Dictionary<string, Role>();

        foreach (var def in roleDefinitions)
        {
            var role = _context.Roles
                .IgnoreQueryFilters()
                .FirstOrDefault(r => r.TenantId == _tenantId && r.Name == def.Name);

            if (role == null)
            {
                role = new Role(_tenantId, def.Name, def.DisplayName)
                {
                    IsStatic = false,
                    IsDefault = def.IsDefault
                };
                role.SetNormalizedName();
                _context.Roles.Add(role);
                _context.SaveChanges();
            }

            var existingPerms = _context.Permissions
                .IgnoreQueryFilters()
                .OfType<RolePermissionSetting>()
                .Where(p => p.TenantId == _tenantId && p.RoleId == role.Id)
                .Select(p => p.Name)
                .ToList();

            var missingPerms = def.Permissions
                .Where(p => !existingPerms.Contains(p))
                .Select(p => new RolePermissionSetting
                {
                    TenantId = _tenantId,
                    RoleId = role.Id,
                    Name = p,
                    IsGranted = true
                })
                .ToList();

            if (missingPerms.Count > 0)
            {
                _context.Permissions.AddRange(missingPerms);
                _context.SaveChanges();
            }

            result[def.Name] = role;
        }

        return result;
    }

    private void CreateUsers(
        Dictionary<string, OrganizationUnit> orgUnits,
        Dictionary<string, Role> roles)
    {
        var hasher = new PasswordHasher<User>(new OptionsWrapper<PasswordHasherOptions>(new PasswordHasherOptions()));

        var sampleUsers = new (string UserName, string Surname, string Name, string Email, string[] RoleNames, string[] OuKeys)[]
        {
            ("giamdoc", "Nguyễn Văn", "Minh", "minh.nv@documentflow.vn", new[] { "Director" }, new[] { "BGD" }),
            ("ketoantruong", "Trần Thị", "Lan", "lan.tt@documentflow.vn", new[] { "Accountant", "DepartmentManager" }, new[] { "TCKT" }),
            ("ketoan", "Lê Hoàng", "Nam", "nam.lh@documentflow.vn", new[] { "Accountant" }, new[] { "TCKT" }),
            ("tp_cntt", "Phạm Quốc", "Bảo", "bao.pq@documentflow.vn", new[] { "DepartmentManager" }, new[] { "CNTT" }),
            ("nv_cntt1", "Vũ Đức", "Anh", "anh.vd@documentflow.vn", new[] { "Employee" }, new[] { "CNTT", "DEV" }),
            ("nv_cntt2", "Hoàng Minh", "Tú", "tu.hm@documentflow.vn", new[] { "Employee" }, new[] { "DEV" }),
            ("tp_hcns", "Đỗ Thị", "Hương", "huong.dt@documentflow.vn", new[] { "DepartmentManager" }, new[] { "HCNS" }),
            ("nv_hcns", "Bùi Thanh", "Thảo", "thao.bt@documentflow.vn", new[] { "Employee" }, new[] { "HCNS" }),
            ("tp_kinhdoanh", "Ngô Quang", "Huy", "huy.nq@documentflow.vn", new[] { "DepartmentManager" }, new[] { "KD" }),
            ("nv_kinhdoanh", "Đặng Thu", "Trang", "trang.dt@documentflow.vn", new[] { "Employee" }, new[] { "KD" })
        };

        foreach (var item in sampleUsers)
        {
            var user = _context.Users
                .IgnoreQueryFilters()
                .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == item.UserName);

            if (user == null)
            {
                user = new User
                {
                    TenantId = _tenantId,
                    UserName = item.UserName,
                    Name = item.Name,
                    Surname = item.Surname,
                    EmailAddress = item.Email,
                    IsEmailConfirmed = true,
                    IsActive = true,
                    SecurityStamp = Guid.NewGuid().ToString("D")
                };
                user.SetNormalizedNames();
                user.Password = hasher.HashPassword(user, "123qwe");

                _context.Users.Add(user);
                _context.SaveChanges();
            }

            foreach (var roleName in item.RoleNames)
            {
                if (!roles.TryGetValue(roleName, out var role)) continue;

                var hasRole = _context.UserRoles
                    .IgnoreQueryFilters()
                    .Any(ur => ur.TenantId == _tenantId && ur.UserId == user.Id && ur.RoleId == role.Id);

                if (!hasRole)
                {
                    _context.UserRoles.Add(new UserRole(_tenantId, user.Id, role.Id));
                }
            }

            foreach (var ouKey in item.OuKeys)
            {
                if (!orgUnits.TryGetValue(ouKey, out var ou)) continue;

                var inOu = _context.UserOrganizationUnits
                    .IgnoreQueryFilters()
                    .Any(uou => uou.TenantId == _tenantId && uou.UserId == user.Id && uou.OrganizationUnitId == ou.Id && !uou.IsDeleted);

                if (!inOu)
                {
                    _context.UserOrganizationUnits.Add(new UserOrganizationUnit(_tenantId, user.Id, ou.Id));
                }
            }

            _context.SaveChanges();
        }
    }

    private void AssignRolesToOrganizationUnits(
        Dictionary<string, OrganizationUnit> orgUnits,
        Dictionary<string, Role> roles)
    {
        // Chỉ gán vai trò chung Employee cho cả phòng ban.
        // Tuyệt đối không gán vai trò quản lý (DepartmentManager, Director) cho toàn bộ OU
        // để tránh việc nhân viên trong phòng tự động thừa hưởng quyền Trưởng phòng.
        var sampleOuRoles = new (string OuKey, string[] RoleNames)[]
        {
            ("BGD", new[] { "Employee" }),
            ("TCKT", new[] { "Employee" }),
            ("CNTT", new[] { "Employee" }),
            ("DEV", new[] { "Employee" }),
            ("HCNS", new[] { "Employee" }),
            ("KD", new[] { "Employee" })
        };

        // Dọn dẹp vai trò quản lý nếu đã từng bị gán nhầm cho toàn bộ OU
        var managerRoleNames = new[] { "DepartmentManager", "Director" };
        var managerRoleIds = roles.Values
            .Where(r => managerRoleNames.Contains(r.Name))
            .Select(r => r.Id)
            .ToList();

        var invalidOuRoles = _context.OrganizationUnitRoles
            .IgnoreQueryFilters()
            .Where(our => our.TenantId == _tenantId && managerRoleIds.Contains(our.RoleId))
            .ToList();

        if (invalidOuRoles.Count > 0)
        {
            _context.OrganizationUnitRoles.RemoveRange(invalidOuRoles);
        }

        foreach (var item in sampleOuRoles)
        {
            if (!orgUnits.TryGetValue(item.OuKey, out var ou)) continue;

            foreach (var roleName in item.RoleNames)
            {
                if (!roles.TryGetValue(roleName, out var role)) continue;

                var exists = _context.OrganizationUnitRoles
                    .IgnoreQueryFilters()
                    .Any(our => our.TenantId == _tenantId && our.OrganizationUnitId == ou.Id && our.RoleId == role.Id && !our.IsDeleted);

                if (!exists)
                {
                    _context.OrganizationUnitRoles.Add(new OrganizationUnitRole(_tenantId, role.Id, ou.Id));
                }
            }
        }

        _context.SaveChanges();
    }

    private void AssignMemberRolesToOrganizationUnits(
        Dictionary<string, OrganizationUnit> orgUnits,
        Dictionary<string, Role> roles)
    {
        var sampleMemberRoles = new (string UserName, string OuKey, string RoleName)[]
        {
            ("giamdoc", "BGD", "Director"),
            ("ketoantruong", "TCKT", "DepartmentManager"),
            ("ketoantruong", "TCKT", "Accountant"),
            ("ketoan", "TCKT", "Accountant"),
            ("tp_cntt", "CNTT", "DepartmentManager"),
            ("nv_cntt1", "CNTT", "Employee"),
            ("nv_cntt1", "DEV", "Employee"),
            ("nv_cntt2", "DEV", "Employee"),
            ("tp_hcns", "HCNS", "DepartmentManager"),
            ("nv_hcns", "HCNS", "Employee"),
            ("tp_kinhdoanh", "KD", "DepartmentManager"),
            ("nv_kinhdoanh", "KD", "Employee")
        };

        foreach (var item in sampleMemberRoles)
        {
            if (!orgUnits.TryGetValue(item.OuKey, out var ou)) continue;
            if (!roles.TryGetValue(item.RoleName, out var role)) continue;

            var user = _context.Users.IgnoreQueryFilters()
                .FirstOrDefault(u => u.TenantId == _tenantId && u.UserName == item.UserName);
            if (user == null) continue;

            var exists = _context.OrganizationUnitUserRoles.IgnoreQueryFilters()
                .Any(x => x.TenantId == _tenantId && x.OrganizationUnitId == ou.Id && x.UserId == user.Id && x.RoleId == role.Id);

            if (!exists)
            {
                _context.OrganizationUnitUserRoles.Add(
                    new OrganizationUnitUserRole(_tenantId, ou.Id, user.Id, role.Id));
            }
        }

        _context.SaveChanges();
    }
}
