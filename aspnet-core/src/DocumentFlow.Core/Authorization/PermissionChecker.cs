using Abp.Authorization;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Authorization;

public class PermissionChecker : PermissionChecker<Role, User>
{
    public PermissionChecker(UserManager userManager)
        : base(userManager)
    {
    }
}
