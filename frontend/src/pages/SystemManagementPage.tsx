import React from 'react';
import { Card, Tabs } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import UsersPage from '@/pages/UsersPage';
import RolesPage from '@/pages/RolesPage';
import OrganizationUnitsPage from '@/pages/OrganizationUnitsPage';
import TenantsPage from '@/pages/TenantsPage';
import AuditLogsPage from '@/pages/AuditLogsPage';
import SettingsPage from '@/pages/SettingsPage';

export const SystemManagementPage: React.FC = () => {
  const items = [
    isGranted(PermissionNames.Pages_Users)
      ? {
          key: 'users',
          label: (
            <span>
              <TeamOutlined className="mr-1.5" />
              {L('Users') || 'Users'}
            </span>
          ),
          children: <UsersPage />,
        }
      : null,
    isGranted(PermissionNames.Pages_Roles)
      ? {
          key: 'roles',
          label: (
            <span>
              <SafetyCertificateOutlined className="mr-1.5" />
              {L('Roles') || 'Roles'}
            </span>
          ),
          children: <RolesPage />,
        }
      : null,
    isGranted(PermissionNames.Pages_OrganizationUnits)
      ? {
          key: 'organization-units',
          label: (
            <span>
              <ApartmentOutlined className="mr-1.5" />
              {L('OrganizationUnits') || 'Organization Units'}
            </span>
          ),
          children: <OrganizationUnitsPage />,
        }
      : null,
    isGranted(PermissionNames.Pages_Tenants)
      ? {
          key: 'tenants',
          label: (
            <span>
              <AppstoreOutlined className="mr-1.5" />
              {L('Tenants') || 'Tenants'}
            </span>
          ),
          children: <TenantsPage />,
        }
      : null,
    isGranted(PermissionNames.Pages_AuditLogs)
      ? {
          key: 'audit-logs',
          label: (
            <span>
              <HistoryOutlined className="mr-1.5" />
              {L('AuditLogs')}
            </span>
          ),
          children: <AuditLogsPage />,
        }
      : null,
    isGranted(PermissionNames.Pages_Settings)
      ? {
          key: 'settings',
          label: (
            <span>
              <SlidersOutlined className="mr-1.5" />
              {L('SystemSettings')}
            </span>
          ),
          children: <SettingsPage />,
        }
      : null,
  ].filter(Boolean) as NonNullable<React.ComponentProps<typeof Tabs>['items']>;

  return (
    <Card title={L('SystemManagement')} className="border-[#E5E5E0]">
      <Tabs defaultActiveKey={items[0]?.key} items={items} destroyInactiveTabPane />
    </Card>
  );
};

export default SystemManagementPage;
