using System;
using System.ComponentModel.DataAnnotations;
using Abp.Application.Services.Dto;
using Abp.Organizations;

namespace DocumentFlow.OrganizationUnits.Dto;

public class OrganizationUnitDto : AuditedEntityDto<long>
{
    public long? ParentId { get; set; }

    public string Code { get; set; }

    public string DisplayName { get; set; }

    public int MemberCount { get; set; }

    public int RoleCount { get; set; }
}

public class CreateOrganizationUnitInput
{
    public long? ParentId { get; set; }

    [Required]
    [StringLength(OrganizationUnit.MaxDisplayNameLength)]
    public string DisplayName { get; set; }
}

public class UpdateOrganizationUnitInput
{
    [Range(1, long.MaxValue)]
    public long Id { get; set; }

    [Required]
    [StringLength(OrganizationUnit.MaxDisplayNameLength)]
    public string DisplayName { get; set; }
}

public class MoveOrganizationUnitInput
{
    [Range(1, long.MaxValue)]
    public long Id { get; set; }

    public long? NewParentId { get; set; }
}

public class GetOrganizationUnitUsersInput : PagedResultRequestDto
{
    [Range(1, long.MaxValue)]
    public long Id { get; set; }

    public string Keyword { get; set; }
}

public class OrganizationUnitUserListDto : EntityDto<long>
{
    public string Name { get; set; }

    public string Surname { get; set; }

    public string UserName { get; set; }

    public string EmailAddress { get; set; }

    public DateTime AddedTime { get; set; }
}

public class GetOrganizationUnitRolesInput : PagedResultRequestDto
{
    [Range(1, long.MaxValue)]
    public long Id { get; set; }

    public string Keyword { get; set; }
}

public class OrganizationUnitRoleListDto : EntityDto<int>
{
    public string DisplayName { get; set; }

    public string Name { get; set; }

    public DateTime AddedTime { get; set; }
}

public class FindOrganizationUnitUsersInput : PagedResultRequestDto
{
    public long OrganizationUnitId { get; set; }

    public string Filter { get; set; }
}

public class FindOrganizationUnitRolesInput : PagedResultRequestDto
{
    public long OrganizationUnitId { get; set; }

    public string Filter { get; set; }
}

public class UsersToOrganizationUnitInput
{
    [Required]
    public long[] UserIds { get; set; }

    [Range(1, long.MaxValue)]
    public long OrganizationUnitId { get; set; }
}

public class UserToOrganizationUnitInput
{
    [Range(1, long.MaxValue)]
    public long UserId { get; set; }

    [Range(1, long.MaxValue)]
    public long OrganizationUnitId { get; set; }
}

public class RolesToOrganizationUnitInput
{
    [Required]
    public int[] RoleIds { get; set; }

    [Range(1, long.MaxValue)]
    public long OrganizationUnitId { get; set; }
}

public class RoleToOrganizationUnitInput
{
    [Range(1, int.MaxValue)]
    public int RoleId { get; set; }

    [Range(1, long.MaxValue)]
    public long OrganizationUnitId { get; set; }
}
