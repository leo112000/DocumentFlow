export const AppRoutes = {
  Login: '/user/login',
  Dashboard: '/dashboard',
  System: '/system',
  Users: '/users',
  Roles: '/roles',
  OrganizationUnits: '/organization-units',
  Tenants: '/tenants',
  Templates: '/templates',
  TemplateDesigner: (templateId = ':templateId', versionId = ':versionId') =>
    `/templates/${templateId}/designer/${versionId}`,
  Delegations: '/delegations',
  Documents: '/documents',
  PendingTasks: '/pending-tasks',
  AuditLogs: '/audit-logs',
  Settings: '/settings',
  Exception: '/exception',
} as const;

export default AppRoutes;
