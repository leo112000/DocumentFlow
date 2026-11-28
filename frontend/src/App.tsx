import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import AppLayout from '@/components/Layout/AppLayout';
import UserLayout from '@/components/Layout/UserLayout';
import ProtectedRoute from '@/components/Router/ProtectedRoute';
import { PermissionNames } from '@/lib/appconst';
import DashboardPage from '@/pages/DashboardPage';
import ExceptionPage from '@/pages/ExceptionPage';
import LoginPage from '@/pages/LoginPage';
import OrganizationUnitsPage from '@/pages/OrganizationUnitsPage';
import RolesPage from '@/pages/RolesPage';
import TenantsPage from '@/pages/TenantsPage';
import UsersPage from '@/pages/UsersPage';
import DocumentTemplatesPage from '@/pages/DocumentTemplatesPage';
import FormDesignerPage from '@/pages/FormDesignerPage';
import DelegationsPage from '@/pages/DelegationsPage';
import DocumentsPage from '@/pages/DocumentsPage';
import PendingTasksPage from '@/pages/PendingTasksPage';
import SystemManagementPage from '@/pages/SystemManagementPage';
import AuditLogsPage from '@/pages/AuditLogsPage';
import SettingsPage from '@/pages/SettingsPage';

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
      </BrowserRouter>
    </ConfigProvider>
  );
};

export default App;
