import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider } from 'antd';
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
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#0F5C5C',
          colorPrimaryHover: '#0B4646',
          colorBgLayout: '#F7F7F5',
          colorBgContainer: '#FFFFFF',
          colorBorder: '#E5E5E0',
          colorBorderSecondary: '#E5E5E0',
          colorText: '#1C1917',
          colorTextSecondary: '#57534E',
          colorTextTertiary: '#A8A29E',
          borderRadius: 6,
          borderRadiusLG: 10,
          boxShadowSecondary: 'none',
          fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Table: {
            headerBg: '#EFEFEB',
            headerColor: '#57534E',
            rowHoverBg: '#F7F7F5',
            borderColor: '#E5E5E0',
          },
          Menu: {
            itemSelectedBg: '#E6F2F2',
            itemSelectedColor: '#0F5C5C',
            itemHoverBg: '#EFEFEB',
          },
          Card: {
            borderRadiusLG: 10,
          },
          Modal: {
            borderRadiusLG: 10,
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
