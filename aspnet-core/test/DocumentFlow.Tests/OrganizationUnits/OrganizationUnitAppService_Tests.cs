using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.UI;
using DocumentFlow.OrganizationUnits;
using DocumentFlow.OrganizationUnits.Dto;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.OrganizationUnits;

public class OrganizationUnitAppService_Tests : DocumentFlowTestBase
{
    private readonly IOrganizationUnitAppService _ouAppService;

    public OrganizationUnitAppService_Tests()
    {
        _ouAppService = Resolve<IOrganizationUnitAppService>();
    }

    [Fact]
    public async Task Should_Create_Update_Move_And_Delete_Organization_Tree()
    {
        // Create root & child
        var root = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput
        {
            DisplayName = "Headquarters"
        });
        var branchA = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput
        {
            DisplayName = "Finance",
            ParentId = root.Id
        });
        var branchB = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput
        {
            DisplayName = "Operations"
        });

        root.Code.ShouldNotBeNullOrWhiteSpace();
        branchA.ParentId.ShouldBe(root.Id);
        branchA.Code.ShouldStartWith(root.Code + ".");

        // Update
        var updated = await _ouAppService.UpdateOrganizationUnit(new UpdateOrganizationUnitInput
        {
            Id = branchA.Id,
            DisplayName = "Finance & Accounting"
        });
        updated.DisplayName.ShouldBe("Finance & Accounting");

        // Move Finance under Operations
        var moved = await _ouAppService.MoveOrganizationUnit(new MoveOrganizationUnitInput
        {
            Id = branchA.Id,
            NewParentId = branchB.Id
        });
        moved.ParentId.ShouldBe(branchB.Id);
        moved.Code.ShouldStartWith(branchB.Code + ".");

        // Delete Operations cascades to Finance
        await _ouAppService.DeleteOrganizationUnit(new EntityDto<long>(branchB.Id));

        var list = await _ouAppService.GetOrganizationUnits();
        list.Items.Any(x => x.Id == branchB.Id).ShouldBeFalse();
        list.Items.Any(x => x.Id == branchA.Id).ShouldBeFalse();
        list.Items.Any(x => x.Id == root.Id).ShouldBeTrue();
    }

    [Fact]
    public async Task Should_Assign_User_To_Multiple_Organization_Units_And_Roles()
    {
        var ou1 = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "IT" });
        var ou2 = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "Security" });

        var tenantId = AbpSession.TenantId;
        var adminUser = await UsingDbContextAsync(async ctx =>
            await ctx.Users.FirstAsync(u => u.TenantId == tenantId && u.UserName == "admin"));
        var adminRole = await UsingDbContextAsync(async ctx =>
            await ctx.Roles.FirstAsync(r => r.TenantId == tenantId));

        // Add same user to two OUs
        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ou1.Id,
            UserIds = new[] { adminUser.Id }
        });
        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ou2.Id,
            UserIds = new[] { adminUser.Id }
        });

        // Add role to OU1
        await _ouAppService.AddRolesToOrganizationUnit(new RolesToOrganizationUnitInput
        {
            OrganizationUnitId = ou1.Id,
            RoleIds = new[] { adminRole.Id }
        });

        var ou1Users = await _ouAppService.GetOrganizationUnitUsers(new GetOrganizationUnitUsersInput { Id = ou1.Id });
        ou1Users.TotalCount.ShouldBe(1);
        ou1Users.Items[0].Id.ShouldBe(adminUser.Id);

        var ou2Users = await _ouAppService.GetOrganizationUnitUsers(new GetOrganizationUnitUsersInput { Id = ou2.Id });
        ou2Users.TotalCount.ShouldBe(1);

        var ou1Roles = await _ouAppService.GetOrganizationUnitRoles(new GetOrganizationUnitRolesInput { Id = ou1.Id });
        ou1Roles.TotalCount.ShouldBe(1);
        ou1Roles.Items[0].Id.ShouldBe(adminRole.Id);

        // Remove user & role
        await _ouAppService.RemoveUserFromOrganizationUnit(new UserToOrganizationUnitInput
        {
            OrganizationUnitId = ou1.Id,
            UserId = adminUser.Id
        });
        await _ouAppService.RemoveRoleFromOrganizationUnit(new RoleToOrganizationUnitInput
        {
            OrganizationUnitId = ou1.Id,
            RoleId = adminRole.Id
        });

        var afterUsers = await _ouAppService.GetOrganizationUnitUsers(new GetOrganizationUnitUsersInput { Id = ou1.Id });
        afterUsers.TotalCount.ShouldBe(0);

        var afterRoles = await _ouAppService.GetOrganizationUnitRoles(new GetOrganizationUnitRolesInput { Id = ou1.Id });
        afterRoles.TotalCount.ShouldBe(0);
    }

    [Fact]
    public async Task Should_Assign_And_Validate_Department_Specific_Roles_For_Members()
    {
        var ou = await _ouAppService.CreateOrganizationUnit(new CreateOrganizationUnitInput { DisplayName = "R&D" });

        var tenantId = AbpSession.TenantId;
        var adminUser = await UsingDbContextAsync(async ctx =>
            await ctx.Users.FirstAsync(u => u.TenantId == tenantId && u.UserName == "admin"));
        var roles = await UsingDbContextAsync(async ctx =>
            await ctx.Roles.Where(r => r.TenantId == tenantId).ToListAsync());

        var roleA = roles[0];
        var roleB = roles.Count > 1 ? roles[1] : null;

        // Định biên chỉ gán roleA vào phòng ban
        await _ouAppService.AddRolesToOrganizationUnit(new RolesToOrganizationUnitInput
        {
            OrganizationUnitId = ou.Id,
            RoleIds = new[] { roleA.Id }
        });

        // Thêm user vào phòng ban
        await _ouAppService.AddUsersToOrganizationUnit(new UsersToOrganizationUnitInput
        {
            OrganizationUnitId = ou.Id,
            UserIds = new[] { adminUser.Id }
        });

        // 1. Phân vai trò hợp lệ: roleA
        await _ouAppService.SetUserRolesInOrganizationUnit(new SetUserRolesInOrganizationUnitInput
        {
            OrganizationUnitId = ou.Id,
            UserId = adminUser.Id,
            RoleIds = new List<int> { roleA.Id }
        });

        var usersAfterAssign = await _ouAppService.GetOrganizationUnitUsers(new GetOrganizationUnitUsersInput { Id = ou.Id });
        usersAfterAssign.TotalCount.ShouldBe(1);
        usersAfterAssign.Items[0].Roles.Count.ShouldBe(1);
        usersAfterAssign.Items[0].Roles[0].RoleId.ShouldBe(roleA.Id);

        // 2. Phân vai trò không hợp lệ: roleB chưa được định biên trong OU -> Phải quăng UserFriendlyException
        if (roleB != null)
        {
            await Should.ThrowAsync<UserFriendlyException>(async () =>
            {
                await _ouAppService.SetUserRolesInOrganizationUnit(new SetUserRolesInOrganizationUnitInput
                {
                    OrganizationUnitId = ou.Id,
                    UserId = adminUser.Id,
                    RoleIds = new List<int> { roleB.Id }
                });
            });
        }

        // 3. Xóa user khỏi phòng ban -> Kiểm tra vai trò trong phòng cũng được dọn sạch
        await _ouAppService.RemoveUserFromOrganizationUnit(new UserToOrganizationUnitInput
        {
            OrganizationUnitId = ou.Id,
            UserId = adminUser.Id
        });

        var remainingRoles = await UsingDbContextAsync(async ctx =>
            await ctx.OrganizationUnitUserRoles.Where(x => x.OrganizationUnitId == ou.Id && x.UserId == adminUser.Id).ToListAsync());
        remainingRoles.ShouldBeEmpty();
    }
}
