import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Layout, Menu, type MenuProps } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import AppHeader from '@/components/Layout/AppHeader';
import ChangePasswordModal from '@/components/Layout/ChangePasswordModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { signalRService } from '@/lib/signalrService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSessionStore } from '@/stores/useSessionStore';

const { Sider, Content } = Layout;

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const { currentLogin, fetchCurrentLoginInformations } = useSessionStore();

  useEffect(() => {
    fetchCurrentLoginInformations();
    signalRService.start();
    return () => {
      signalRService.stop();
    };
  }, [fetchCurrentLoginInformations]);

  const navItems: MenuProps['items'] = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: L('Dashboard') || 'Dashboard' },
    isGranted(PermissionNames.Pages_Users)
      ? { key: '/users', icon: <TeamOutlined />, label: L('Users') || 'Users' }
      : null,
    isGranted(PermissionNames.Pages_Roles)
      ? { key: '/roles', icon: <SafetyCertificateOutlined />, label: L('Roles') || 'Roles' }
      : null,
    isGranted(PermissionNames.Pages_OrganizationUnits)
      ? { key: '/organization-units', icon: <ApartmentOutlined />, label: L('OrganizationUnits') || 'Organization Units' }
      : null,
    isGranted(PermissionNames.Pages_Tenants)
      ? { key: '/tenants', icon: <AppstoreOutlined />, label: L('Tenants') || 'Tenants' }
      : null,
    isGranted(PermissionNames.DocumentFlow_Documents)
      ? { key: '/documents', icon: <FileTextOutlined />, label: L('Documents') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Documents)
      ? { key: '/pending-tasks', icon: <InboxOutlined />, label: L('PendingTasksTitle') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Templates)
      ? { key: '/templates', icon: <FileDoneOutlined />, label: L('TemplatesAndWorkflows') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Delegations)
      ? { key: '/delegations', icon: <SwapOutlined />, label: L('Delegations') }
      : null,
    { key: '/about', icon: <InfoCircleOutlined />, label: L('About') || 'About' },
  ].filter(Boolean) as MenuProps['items'];

  const selectedKey =
    navItems?.find((item) => item && location.pathname.startsWith(String(item.key)))?.key ||
    '/dashboard';

  return (
    <Layout className="min-h-screen">
      <Sider trigger={null} collapsible collapsed={collapsed} width={240} className="!bg-slate-900 shadow-lg">
        <div
          onClick={() => navigate('/dashboard')}
          className="flex h-16 cursor-pointer items-center gap-3 border-b border-slate-800 px-5"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <FileDoneOutlined className="text-lg" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="truncate text-base font-bold tracking-tight text-white">DocumentFlow</div>
              <div className="truncate text-[11px] text-slate-400">Approval &amp; Workflow</div>
            </div>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[String(selectedKey)]}
          items={navItems}
          onClick={({ key }) => navigate(key)}
          className="!border-none !bg-slate-900 px-2 py-3"
        />
      </Sider>

      <Layout>
        <AppHeader
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          currentLogin={currentLogin}
          onOpenChangePassword={() => setChangePassOpen(true)}
          onLogout={logout}
        />

        <Content className="p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </Content>
      </Layout>

      <ChangePasswordModal open={changePassOpen} onClose={() => setChangePassOpen(false)} />
    </Layout>
  );
};

export default AppLayout;
