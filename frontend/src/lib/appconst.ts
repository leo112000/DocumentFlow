export const PermissionNames = {
  Pages_Tenants: 'Pages.Tenants',
  Pages_Users: 'Pages.Users',
  Pages_Users_Activation: 'Pages.Users.Activation',
  Pages_Roles: 'Pages.Roles',
  Pages_OrganizationUnits: 'Pages.OrganizationUnits',
  Pages_OrganizationUnits_ManageOrganizationTree: 'Pages.OrganizationUnits.ManageOrganizationTree',
  Pages_OrganizationUnits_ManageMembers: 'Pages.OrganizationUnits.ManageMembers',
  Pages_OrganizationUnits_ManageRoles: 'Pages.OrganizationUnits.ManageRoles',
  DocumentFlow_Templates: 'DocumentFlow.Templates',
  DocumentFlow_Templates_Manage: 'DocumentFlow.Templates.Manage',
  DocumentFlow_Delegations: 'DocumentFlow.Delegations',
  DocumentFlow_Delegations_Manage: 'DocumentFlow.Delegations.Manage',
  DocumentFlow_Delegations_ManageAll: 'DocumentFlow.Delegations.ManageAll',
  DocumentFlow_Documents: 'DocumentFlow.Documents',
  DocumentFlow_Documents_Create: 'DocumentFlow.Documents.Create',
  DocumentFlow_Documents_ViewDepartment: 'DocumentFlow.Documents.ViewDepartment',
  DocumentFlow_Documents_ViewAll: 'DocumentFlow.Documents.ViewAll',
  Pages_AuditLogs: 'Pages.AuditLogs',
  Pages_Settings: 'Pages.Settings',
} as const;

const AppConsts = {
  userManagement: {
    defaultAdminUserName: 'admin',
  },
  localization: {
    defaultLocalizationSourceName: 'DocumentFlow',
  },
  authorization: {
    encryptedAuthTokenName: 'enc_auth_token',
  },
  permissions: PermissionNames,
  appBaseUrl: import.meta.env.VITE_APP_BASE_URL || 'http://localhost:3000',
  remoteServiceBaseUrl: import.meta.env.VITE_REMOTE_SERVICE_BASE_URL || 'https://localhost:44311/',
};

export default AppConsts;
