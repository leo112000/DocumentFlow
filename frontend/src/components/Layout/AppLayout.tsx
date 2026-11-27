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
  SettingOutlined,
  SwapOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import AppHeader from '@/components/Layout/AppHeader';
import ChangePasswordModal from '@/components/Layout/ChangePasswordModal';
import ProfileModal from '@/components/Layout/ProfileModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { signalRService } from '@/lib/signalrService';
import { profileService } from '@/services/profileService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useSessionStore } from '@/stores/useSessionStore';

const { Sider, Content } = Layout;

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const { currentLogin, fetchCurrentLoginInformations } = useSessionStore();

  useEffect(() => {
    fetchCurrentLoginInformations();
    profileService
      .getMyProfile()
      .then((p) => setAvatarUrl(p.avatarUrl || null))
      .catch(() => {});
    useNotificationStore.getState().loadNotifications();
    signalRService.start();
    return () => {
      signalRService.stop();
    };
  }, [fetchCurrentLoginInformations]);

  const systemChildren: MenuProps['items'] = [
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
  ].filter(Boolean) as MenuProps['items'];

  const navItems: MenuProps['items'] = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: L('Dashboard') || 'Dashboard' },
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
    systemChildren && systemChildren.length > 0
      ? {
          key: 'system',
          icon: <SettingOutlined />,
          label: L('SystemManagement'),
          children: systemChildren,
        }
      : null,
    { key: '/about', icon: <InfoCircleOutlined />, label: L('About') || 'About' },
  ].filter(Boolean) as MenuProps['items'];

  const findSelectedKey = (): string => {
    for (const item of navItems || []) {
      if (!item) continue;
      if ('children' in item && Array.isArray(item.children)) {
        const child = item.children.find((c) => c && location.pathname.startsWith(String(c.key)));
        if (child) return String(child.key);
      }
      if (location.pathname.startsWith(String(item.key))) {
        return String(item.key);
      }
    }
    return '/dashboard';
  };

  const selectedKey = findSelectedKey();
  const isSystemChildActive = ['/users', '/roles', '/organization-units', '/tenants'].some((p) =>
    location.pathname.startsWith(p)
  );

  return (
    <Layout className="min-h-screen bg-[#F7F7F5]">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        className="border-r border-[#E5E5E0] !bg-[#F2F2EE]"
      >
        <div
          onClick={() => navigate('/dashboard')}
          className="flex h-14 cursor-pointer items-center gap-3 border-b border-[#E5E5E0] px-5"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0F5C5C] text-white">
            <FileDoneOutlined className="text-base" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="truncate text-sm font-bold tracking-tight text-[#1C1917]">DocumentFlow</div>
              <div className="truncate text-[11px] text-[#57534E]">Enterprise Approval</div>
            </div>
          )}
        </div>

        <Menu
          theme="light"
          mode="inline"
          selectedKeys={[String(selectedKey)]}
          defaultOpenKeys={isSystemChildActive ? ['system'] : []}
          items={navItems}
          onClick={({ key }) => navigate(key)}
          className="!border-none !bg-[#F2F2EE] px-2 py-3 font-medium"
        />
      </Sider>

      <Layout>
        <AppHeader
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          currentLogin={currentLogin}
          avatarUrl={avatarUrl}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenChangePassword={() => setChangePassOpen(true)}
          onLogout={logout}
        />

        <Content className="p-4">
          <div className="w-full">
            <Outlet />
          </div>
        </Content>
      </Layout>

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onUpdated={(p) => {
          setAvatarUrl(p.avatarUrl || null);
          fetchCurrentLoginInformations();
        }}
      />
      <ChangePasswordModal open={changePassOpen} onClose={() => setChangePassOpen(false)} />
    </Layout>
  );
};

export default AppLayout;
