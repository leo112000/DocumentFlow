using DocumentFlow.Roles.Dto;
using System.Collections.Generic;

namespace DocumentFlow.Web.Models.Users;

public class UserListViewModel
{
    public IReadOnlyList<RoleDto> Roles { get; set; }
}
