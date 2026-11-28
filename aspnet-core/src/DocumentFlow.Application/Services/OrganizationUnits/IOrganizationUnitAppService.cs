using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.OrganizationUnits.Dto;

namespace DocumentFlow.OrganizationUnits;

public interface IOrganizationUnitAppService : IApplicationService
{
    Task<ListResultDto<OrganizationUnitDto>> GetOrganizationUnits();

    Task<ListResultDto<OrganizationUnitDto>> GetMyOrganizationUnits();

    Task<PagedResultDto<OrganizationUnitUserListDto>> GetOrganizationUnitUsers(GetOrganizationUnitUsersInput input);

    Task<PagedResultDto<OrganizationUnitRoleListDto>> GetOrganizationUnitRoles(GetOrganizationUnitRolesInput input);

    Task<OrganizationUnitDto> CreateOrganizationUnit(CreateOrganizationUnitInput input);

    Task<OrganizationUnitDto> UpdateOrganizationUnit(UpdateOrganizationUnitInput input);

    Task<OrganizationUnitDto> MoveOrganizationUnit(MoveOrganizationUnitInput input);

    Task DeleteOrganizationUnit(EntityDto<long> input);

    Task RemoveUserFromOrganizationUnit(UserToOrganizationUnitInput input);

    Task RemoveRoleFromOrganizationUnit(RoleToOrganizationUnitInput input);

    Task AddUsersToOrganizationUnit(UsersToOrganizationUnitInput input);

    Task SetUserRolesInOrganizationUnit(SetUserRolesInOrganizationUnitInput input);

    Task AddRolesToOrganizationUnit(RolesToOrganizationUnitInput input);

    Task<PagedResultDto<NameValueDto>> FindUsers(FindOrganizationUnitUsersInput input);

    Task<PagedResultDto<NameValueDto>> FindRoles(FindOrganizationUnitRolesInput input);
}
