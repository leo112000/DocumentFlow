using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Authorization.Users;
using Abp.Domain.Repositories;
using Abp.Extensions;
using Abp.Linq.Extensions;
using Abp.Organizations;
using Abp.Runtime.Session;
using Abp.UI;
using DocumentFlow.Authorization;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Organizations;
using DocumentFlow.OrganizationUnits.Dto;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.OrganizationUnits;

[AbpAuthorize]
public class OrganizationUnitAppService : DocumentFlowAppServiceBase, IOrganizationUnitAppService
{
    private readonly OrganizationUnitManager _organizationUnitManager;
    private readonly IRepository<OrganizationUnit, long> _organizationUnitRepository;
    private readonly IRepository<UserOrganizationUnit, long> _userOrganizationUnitRepository;
    private readonly IRepository<OrganizationUnitRole, long> _organizationUnitRoleRepository;
    private readonly IRepository<OrganizationUnitUserRole, long> _ouUserRoleRepository;
    private readonly IRepository<Role> _roleRepository;

    public OrganizationUnitAppService(
        OrganizationUnitManager organizationUnitManager,
        IRepository<OrganizationUnit, long> organizationUnitRepository,
        IRepository<UserOrganizationUnit, long> userOrganizationUnitRepository,
        IRepository<OrganizationUnitRole, long> organizationUnitRoleRepository,
        IRepository<OrganizationUnitUserRole, long> ouUserRoleRepository,
        IRepository<Role> roleRepository)
    {
        _organizationUnitManager = organizationUnitManager;
        _organizationUnitRepository = organizationUnitRepository;
        _userOrganizationUnitRepository = userOrganizationUnitRepository;
        _organizationUnitRoleRepository = organizationUnitRoleRepository;
        _ouUserRoleRepository = ouUserRoleRepository;
        _roleRepository = roleRepository;
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits)]
    public async Task<ListResultDto<OrganizationUnitDto>> GetOrganizationUnits()
    {
        var organizationUnits = await _organizationUnitRepository.GetAll()
            .AsNoTracking()
            .OrderBy(ou => ou.Code)
            .ToListAsync();

        var memberCounts = await _userOrganizationUnitRepository.GetAll()
            .AsNoTracking()
            .GroupBy(uou => uou.OrganizationUnitId)
            .Select(g => new { OrganizationUnitId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.OrganizationUnitId, x => x.Count);

        var roleCounts = await _organizationUnitRoleRepository.GetAll()
            .AsNoTracking()
            .GroupBy(our => our.OrganizationUnitId)
            .Select(g => new { OrganizationUnitId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.OrganizationUnitId, x => x.Count);

        var dtos = organizationUnits.Select(ou =>
        {
            var dto = ObjectMapper.Map<OrganizationUnitDto>(ou);
            dto.MemberCount = memberCounts.GetValueOrDefault(ou.Id);
            dto.RoleCount = roleCounts.GetValueOrDefault(ou.Id);
            return dto;
        }).ToList();

        return new ListResultDto<OrganizationUnitDto>(dtos);
    }

    [AbpAuthorize]
    public async Task<ListResultDto<OrganizationUnitDto>> GetMyOrganizationUnits()
    {
        var currentUserId = AbpSession.GetUserId();
        var myOuIds = await _userOrganizationUnitRepository.GetAll()
            .AsNoTracking()
            .Where(uou => uou.UserId == currentUserId)
            .Select(uou => uou.OrganizationUnitId)
            .ToListAsync();

        var query = _organizationUnitRepository.GetAll().AsNoTracking();

        var canManage = await PermissionChecker.IsGrantedAsync(PermissionNames.Pages_OrganizationUnits);
        if (myOuIds.Count == 0 && canManage)
        {
            var allOus = await query.OrderBy(ou => ou.Code).ToListAsync();
            return new ListResultDto<OrganizationUnitDto>(ObjectMapper.Map<List<OrganizationUnitDto>>(allOus));
        }

        var organizationUnits = await query
            .Where(ou => myOuIds.Contains(ou.Id))
            .OrderBy(ou => ou.Code)
            .ToListAsync();

        var dtos = ObjectMapper.Map<List<OrganizationUnitDto>>(organizationUnits);
        return new ListResultDto<OrganizationUnitDto>(dtos);
    }

    public async Task<PagedResultDto<OrganizationUnitUserListDto>> GetOrganizationUnitUsers(GetOrganizationUnitUsersInput input)
    {
        var query = from uou in _userOrganizationUnitRepository.GetAll().AsNoTracking()
                    join ou in _organizationUnitRepository.GetAll().AsNoTracking() on uou.OrganizationUnitId equals ou.Id
                    join user in UserManager.Users.AsNoTracking() on uou.UserId equals user.Id
                    where uou.OrganizationUnitId == input.Id
                    select new { uou, user };

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                x.user.UserName.Contains(kw) ||
                x.user.Name.Contains(kw) ||
                x.user.Surname.Contains(kw) ||
                x.user.EmailAddress.Contains(kw));
        }

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderBy(x => x.user.Name)
            .ThenBy(x => x.user.Surname)
            .PageBy(input)
            .ToListAsync();

        var userIds = items.Select(x => x.user.Id).ToList();
        var userRolesMap = (await (from our in _ouUserRoleRepository.GetAll().AsNoTracking()
                                   join r in _roleRepository.GetAll().AsNoTracking() on our.RoleId equals r.Id
                                   where our.OrganizationUnitId == input.Id && userIds.Contains(our.UserId)
                                   select new
                                   {
                                       our.UserId,
                                       our.RoleId,
                                       r.Name,
                                       r.DisplayName
                                   }).ToListAsync())
                           .GroupBy(x => x.UserId)
                           .ToDictionary(
                               g => g.Key,
                               g => g.Select(x => new OrganizationUnitUserRoleDto
                               {
                                   RoleId = x.RoleId,
                                   RoleName = x.Name,
                                   RoleDisplayName = x.DisplayName
                               }).ToList()
                           );

        var dtos = items.Select(item =>
        {
            var dto = ObjectMapper.Map<OrganizationUnitUserListDto>(item.user);
            dto.AddedTime = item.uou.CreationTime;
            dto.Roles = userRolesMap.GetValueOrDefault(item.user.Id, new List<OrganizationUnitUserRoleDto>());
            return dto;
        }).ToList();

        return new PagedResultDto<OrganizationUnitUserListDto>(totalCount, dtos);
    }

    public async Task<PagedResultDto<OrganizationUnitRoleListDto>> GetOrganizationUnitRoles(GetOrganizationUnitRolesInput input)
    {
        var query = from our in _organizationUnitRoleRepository.GetAll().AsNoTracking()
                    join ou in _organizationUnitRepository.GetAll().AsNoTracking() on our.OrganizationUnitId equals ou.Id
                    join role in _roleRepository.GetAll().AsNoTracking() on our.RoleId equals role.Id
                    where our.OrganizationUnitId == input.Id
                    select new { our, role };

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                x.role.Name.Contains(kw) ||
                x.role.DisplayName.Contains(kw));
        }

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderBy(x => x.role.DisplayName)
            .PageBy(input)
            .ToListAsync();

        var dtos = items.Select(item =>
        {
            var dto = ObjectMapper.Map<OrganizationUnitRoleListDto>(item.role);
            dto.AddedTime = item.our.CreationTime;
            return dto;
        }).ToList();

        return new PagedResultDto<OrganizationUnitRoleListDto>(totalCount, dtos);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree)]
    public async Task<OrganizationUnitDto> CreateOrganizationUnit(CreateOrganizationUnitInput input)
    {
        var organizationUnit = new OrganizationUnit(AbpSession.TenantId, input.DisplayName, input.ParentId);

        await _organizationUnitManager.CreateAsync(organizationUnit);
        await CurrentUnitOfWork.SaveChangesAsync();

        return ObjectMapper.Map<OrganizationUnitDto>(organizationUnit);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree)]
    public async Task<OrganizationUnitDto> UpdateOrganizationUnit(UpdateOrganizationUnitInput input)
    {
        var organizationUnit = await _organizationUnitRepository.GetAsync(input.Id);
        organizationUnit.DisplayName = input.DisplayName;

        await _organizationUnitManager.UpdateAsync(organizationUnit);

        return await CreateOrganizationUnitDto(organizationUnit);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree)]
    public async Task<OrganizationUnitDto> MoveOrganizationUnit(MoveOrganizationUnitInput input)
    {
        await _organizationUnitManager.MoveAsync(input.Id, input.NewParentId);
        await CurrentUnitOfWork.SaveChangesAsync();

        var ou = await _organizationUnitRepository.GetAsync(input.Id);
        return await CreateOrganizationUnitDto(ou);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree)]
    public async Task DeleteOrganizationUnit(EntityDto<long> input)
    {
        await _userOrganizationUnitRepository.DeleteAsync(uou => uou.OrganizationUnitId == input.Id);
        await _organizationUnitRoleRepository.DeleteAsync(our => our.OrganizationUnitId == input.Id);
        await _ouUserRoleRepository.DeleteAsync(our => our.OrganizationUnitId == input.Id);
        await _organizationUnitManager.DeleteAsync(input.Id);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageMembers)]
    public async Task RemoveUserFromOrganizationUnit(UserToOrganizationUnitInput input)
    {
        await UserManager.RemoveFromOrganizationUnitAsync(input.UserId, input.OrganizationUnitId);
        await _ouUserRoleRepository.DeleteAsync(our => our.OrganizationUnitId == input.OrganizationUnitId && our.UserId == input.UserId);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageRoles)]
    public async Task RemoveRoleFromOrganizationUnit(RoleToOrganizationUnitInput input)
    {
        await _organizationUnitRoleRepository.DeleteAsync(
            our => our.OrganizationUnitId == input.OrganizationUnitId && our.RoleId == input.RoleId);
        await _ouUserRoleRepository.DeleteAsync(
            our => our.OrganizationUnitId == input.OrganizationUnitId && our.RoleId == input.RoleId);
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageMembers)]
    public async Task AddUsersToOrganizationUnit(UsersToOrganizationUnitInput input)
    {
        if (input.RoleIds != null && input.RoleIds.Length > 0)
        {
            var allowedRoleIds = await _organizationUnitRoleRepository.GetAll().AsNoTracking()
                .Where(our => our.OrganizationUnitId == input.OrganizationUnitId)
                .Select(our => our.RoleId)
                .ToListAsync();

            var invalidRoles = input.RoleIds.Except(allowedRoleIds).ToList();
            if (invalidRoles.Any())
            {
                throw new UserFriendlyException("Chỉ được gán những vai trò đã được định biên cho phòng ban này.");
            }
        }

        foreach (var userId in input.UserIds.Distinct())
        {
            await UserManager.AddToOrganizationUnitAsync(userId, input.OrganizationUnitId);

            if (input.RoleIds != null && input.RoleIds.Length > 0)
            {
                foreach (var roleId in input.RoleIds.Distinct())
                {
                    await _ouUserRoleRepository.InsertAsync(
                        new OrganizationUnitUserRole(AbpSession.TenantId, input.OrganizationUnitId, userId, roleId));
                }
            }
        }
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageMembers)]
    public async Task SetUserRolesInOrganizationUnit(SetUserRolesInOrganizationUnitInput input)
    {
        var isInOu = await _userOrganizationUnitRepository.GetAll().AsNoTracking()
            .AnyAsync(uou => uou.OrganizationUnitId == input.OrganizationUnitId && uou.UserId == input.UserId);
        if (!isInOu)
        {
            throw new UserFriendlyException("Người dùng không thuộc phòng ban này.");
        }

        var allowedRoleIds = await _organizationUnitRoleRepository.GetAll().AsNoTracking()
            .Where(our => our.OrganizationUnitId == input.OrganizationUnitId)
            .Select(our => our.RoleId)
            .ToListAsync();

        var invalidRoles = input.RoleIds.Except(allowedRoleIds).ToList();
        if (invalidRoles.Any())
        {
            throw new UserFriendlyException("Chỉ được gán những vai trò đã được định biên cho phòng ban này.");
        }

        await _ouUserRoleRepository.DeleteAsync(x => x.OrganizationUnitId == input.OrganizationUnitId && x.UserId == input.UserId);

        foreach (var roleId in input.RoleIds.Distinct())
        {
            await _ouUserRoleRepository.InsertAsync(
                new OrganizationUnitUserRole(AbpSession.TenantId, input.OrganizationUnitId, input.UserId, roleId));
        }
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageRoles)]
    public async Task AddRolesToOrganizationUnit(RolesToOrganizationUnitInput input)
    {
        var existingRoleIds = await _organizationUnitRoleRepository.GetAll()
            .Where(our => our.OrganizationUnitId == input.OrganizationUnitId)
            .Select(our => our.RoleId)
            .ToListAsync();

        foreach (var roleId in input.RoleIds.Distinct().Where(id => !existingRoleIds.Contains(id)))
        {
            await _organizationUnitRoleRepository.InsertAsync(
                new OrganizationUnitRole(AbpSession.TenantId, roleId, input.OrganizationUnitId));
        }
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageMembers)]
    public async Task<PagedResultDto<NameValueDto>> FindUsers(FindOrganizationUnitUsersInput input)
    {
        var userIdsInOrganizationUnit = _userOrganizationUnitRepository.GetAll()
            .Where(uou => uou.OrganizationUnitId == input.OrganizationUnitId)
            .Select(uou => uou.UserId);

        var query = UserManager.Users
            .Where(u => !userIdsInOrganizationUnit.Contains(u.Id))
            .WhereIf(
                !input.Filter.IsNullOrWhiteSpace(),
                u =>
                    u.Name.Contains(input.Filter) ||
                    u.Surname.Contains(input.Filter) ||
                    u.UserName.Contains(input.Filter) ||
                    u.EmailAddress.Contains(input.Filter)
            );

        var totalCount = await query.CountAsync();
        var users = await query
            .OrderBy(u => u.Name)
            .ThenBy(u => u.Surname)
            .PageBy(input)
            .ToListAsync();

        return new PagedResultDto<NameValueDto>(
            totalCount,
            users.Select(u => new NameValueDto($"{u.FullName} ({u.UserName})", u.Id.ToString())).ToList()
        );
    }

    [AbpAuthorize(PermissionNames.Pages_OrganizationUnits_ManageRoles)]
    public async Task<PagedResultDto<NameValueDto>> FindRoles(FindOrganizationUnitRolesInput input)
    {
        var roleIdsInOrganizationUnit = _organizationUnitRoleRepository.GetAll()
            .Where(our => our.OrganizationUnitId == input.OrganizationUnitId)
            .Select(our => our.RoleId);

        var query = _roleRepository.GetAll()
            .Where(r => !roleIdsInOrganizationUnit.Contains(r.Id))
            .WhereIf(
                !input.Filter.IsNullOrWhiteSpace(),
                r => r.Name.Contains(input.Filter) || r.DisplayName.Contains(input.Filter)
            );

        var totalCount = await query.CountAsync();
        var roles = await query
            .OrderBy(r => r.DisplayName)
            .PageBy(input)
            .ToListAsync();

        return new PagedResultDto<NameValueDto>(
            totalCount,
            roles.Select(r => new NameValueDto($"{r.DisplayName} ({r.Name})", r.Id.ToString())).ToList()
        );
    }

    private async Task<OrganizationUnitDto> CreateOrganizationUnitDto(OrganizationUnit organizationUnit)
    {
        var dto = ObjectMapper.Map<OrganizationUnitDto>(organizationUnit);
        dto.MemberCount = await _userOrganizationUnitRepository.CountAsync(uou => uou.OrganizationUnitId == organizationUnit.Id);
        dto.RoleCount = await _organizationUnitRoleRepository.CountAsync(our => our.OrganizationUnitId == organizationUnit.Id);
        return dto;
    }
}
