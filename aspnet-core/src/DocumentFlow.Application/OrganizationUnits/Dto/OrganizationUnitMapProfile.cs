using Abp.Organizations;
using AutoMapper;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.OrganizationUnits.Dto;

public class OrganizationUnitMapProfile : Profile
{
    public OrganizationUnitMapProfile()
    {
        CreateMap<OrganizationUnit, OrganizationUnitDto>();
        CreateMap<User, OrganizationUnitUserListDto>();
        CreateMap<Role, OrganizationUnitRoleListDto>();
    }
}
