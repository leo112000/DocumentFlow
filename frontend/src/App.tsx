import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider, Spin, theme } from 'antd';
import AppLayout from '@/components/Layout/AppLayout';
import UserLayout from '@/components/Layout/UserLayout';
import ProtectedRoute from '@/components/Router/ProtectedRoute';
import { PermissionNames } from '@/lib/appconst';

// P1 Performance: Code-splitting với React.lazy() cho các trang
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ExceptionPage = lazy(() => import('@/pages/ExceptionPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const OrganizationUnitsPage = lazy(() => import('@/pages/OrganizationUnitsPage'));
const RolesPage = lazy(() => import('@/pages/RolesPage'));
const TenantsPage = lazy(() => import('@/pages/TenantsPage'));
const UsersPage = lazy(() => import('@/pages/UsersPage'));
const DocumentTemplatesPage = lazy(() => import('@/pages/DocumentTemplatesPage'));
const FormDesignerPage = lazy(() => import('@/pages/FormDesignerPage'));
const DelegationsPage = lazy(() => import('@/pages/DelegationsPage'));
const DocumentsPage = lazy(() => import('@/pages/DocumentsPage'));
const PendingTasksPage = lazy(() => import('@/pages/PendingTasksPage'));
const SystemManagementPage = lazy(() => import('@/pages/SystemManagementPage'));
const AuditLogsPage = lazy(() => import('@/pages/AuditLogsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

const PageFallback: React.FC = () => (
  <div style={{ display: 'flex', minHeight: '60vh', width: '100%', alignItems: 'center', justifyContent: 'center' }}>
    <Spin size="large" />
  </div>
);

export const App: React.FC = () => {
  useEffect(() => {
    // Đảm bảo cố định chế độ sáng (Light Mode) và dọn sạch class dark cũ nếu có
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
      localStorage.removeItem('df_theme');
    }
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#0284c7',
          colorPrimaryHover: '#0369a1',
          colorSuccess: '#10b981',
          colorWarning: '#f59e0b',
          colorError: '#ef4444',
          colorBgLayout: '#f8fafc',
          colorBgContainer: '#ffffff',
          colorBorder: '#e2e8f0',
          colorBorderSecondary: '#f1f5f9',
          colorText: '#0f172a',
          colorTextSecondary: '#334155',
          colorTextTertiary: '#94a3b8',
          borderRadius: 8,
          borderRadiusLG: 12,
          boxShadowSecondary: '0 1px 3px rgba(15, 23, 42, 0.05)',
          fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Table: {
            headerBg: '#f1f5f9',
            headerColor: '#64748b',
            rowHoverBg: '#f8fafc',
            borderColor: '#e2e8f0',
          },
          Menu: {
            itemSelectedBg: '#f0f9ff',
            itemSelectedColor: '#0284c7',
            itemHoverBg: '#f8fafc',
            itemColor: '#64748b',
          },
          Card: {
            borderRadiusLG: 12,
          },
          Modal: {
            borderRadiusLG: 12,
          },
        },
      }}
    >
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route element={<UserLayout />}>
              <Route path="/user/login" element={<LoginPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/system" element={<SystemManagementPage />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_Users}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roles"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_Roles}>
                    <RolesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organization-units"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_OrganizationUnits}>
                    <OrganizationUnitsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tenants"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_Tenants}>
                    <TenantsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/templates"
                element={
                  <ProtectedRoute permission={PermissionNames.DocumentFlow_Templates}>
                    <DocumentTemplatesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/templates/:templateId/designer/:versionId"
                element={
                  <ProtectedRoute permission={PermissionNames.DocumentFlow_Templates}>
                    <FormDesignerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/delegations"
                element={
                  <ProtectedRoute permission={PermissionNames.DocumentFlow_Delegations}>
                    <DelegationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/documents"
                element={
                  <ProtectedRoute permission={PermissionNames.DocumentFlow_Documents}>
                    <DocumentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pending-tasks"
                element={
                  <ProtectedRoute permission={PermissionNames.DocumentFlow_Documents}>
                    <PendingTasksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_AuditLogs}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute permission={PermissionNames.Pages_Settings}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/exception" element={<ExceptionPage />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/exception?type=404" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ConfigProvider>
  );
};

export default App;
