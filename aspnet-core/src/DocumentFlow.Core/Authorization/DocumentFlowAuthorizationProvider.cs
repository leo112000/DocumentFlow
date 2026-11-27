using Abp.Authorization;
using Abp.Localization;
using Abp.MultiTenancy;

namespace DocumentFlow.Authorization;

public class DocumentFlowAuthorizationProvider : AuthorizationProvider
{
    public override void SetPermissions(IPermissionDefinitionContext context)
    {
        context.CreatePermission(PermissionNames.Pages_Users, L("Users"));
        context.CreatePermission(PermissionNames.Pages_Users_Activation, L("UsersActivation"));
        context.CreatePermission(PermissionNames.Pages_Roles, L("Roles"));
        context.CreatePermission(PermissionNames.Pages_Tenants, L("Tenants"), multiTenancySides: MultiTenancySides.Host);

        var organizationUnits = context.CreatePermission(PermissionNames.Pages_OrganizationUnits, L("OrganizationUnits"));
        organizationUnits.CreateChildPermission(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree, L("ManagingOrganizationTree"));
        organizationUnits.CreateChildPermission(PermissionNames.Pages_OrganizationUnits_ManageMembers, L("ManagingMembers"));
        organizationUnits.CreateChildPermission(PermissionNames.Pages_OrganizationUnits_ManageRoles, L("ManagingRoles"));

        var delegations = context.CreatePermission(PermissionNames.DocumentFlow_Delegations, L("Delegations"));
        delegations.CreateChildPermission(PermissionNames.DocumentFlow_Delegations_Manage, L("ManageDelegations"));
        delegations.CreateChildPermission(PermissionNames.DocumentFlow_Delegations_ManageAll, L("ManageAllDelegations"));

        var templates = context.CreatePermission(PermissionNames.DocumentFlow_Templates, L("DocumentTemplates"));
        templates.CreateChildPermission(PermissionNames.DocumentFlow_Templates_Manage, L("ManageDocumentTemplates"));

        var documents = context.CreatePermission(PermissionNames.DocumentFlow_Documents, L("Documents"));
        documents.CreateChildPermission(PermissionNames.DocumentFlow_Documents_Create, L("CreateDocuments"));
        documents.CreateChildPermission(PermissionNames.DocumentFlow_Documents_ViewDepartment, L("ViewDepartmentDocuments"));
        documents.CreateChildPermission(PermissionNames.DocumentFlow_Documents_ViewAll, L("ViewAllDocuments"));

        context.CreatePermission(PermissionNames.Pages_AuditLogs, L("AuditLogs"));
        context.CreatePermission(PermissionNames.Pages_Settings, L("SystemSettings"));
    }

    private static ILocalizableString L(string name)
    {
        return new LocalizableString(name, DocumentFlowConsts.LocalizationSourceName);
    }
}
