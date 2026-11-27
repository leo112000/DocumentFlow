import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import AppLayout from '@/components/Layout/AppLayout';
import UserLayout from '@/components/Layout/UserLayout';
import ProtectedRoute from '@/components/Router/ProtectedRoute';
import { PermissionNames } from '@/lib/appconst';
import AboutPage from '@/pages/AboutPage';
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

export const App: React.FC = () => {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#4f46e5',
          borderRadius: 8,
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
            <Route path="/about" element={<AboutPage />} />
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
