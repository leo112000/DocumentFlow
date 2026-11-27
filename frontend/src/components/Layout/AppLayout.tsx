import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Layout, Menu, type MenuProps } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  HistoryOutlined,
  InboxOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SlidersOutlined,
  SwapOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import AppHeader from '@/components/Layout/AppHeader';
import ChangePasswordModal from '@/components/Layout/ChangePasswordModal';
import ProfileModal from '@/components/Layout/ProfileModal';
import { PermissionNames } from '@/lib/appconst';
import { getAbp, isGranted, L, Lf } from '@/lib/abpUtility';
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
  const [branding, setBranding] = useState<{ appName: string; appLogoUrl: string | null }>(() => {
    const abp = getAbp();
    return {
      appName: abp?.setting?.get?.('DocumentFlow.AppName') || 'DocumentFlow',
      appLogoUrl: abp?.setting?.get?.('DocumentFlow.AppLogoUrl') || null,
    };
  });

  useEffect(() => {
    const syncBranding = () => {
      const abp = getAbp();
      const nextName = abp?.setting?.get?.('DocumentFlow.AppName') || 'DocumentFlow';
      const nextLogo = abp?.setting?.get?.('DocumentFlow.AppLogoUrl') || null;
      setBranding({ appName: nextName, appLogoUrl: nextLogo });
      document.title = `${nextName} — Enterprise Approval & Document System`;
    };
    syncBranding();
    window.addEventListener('df:branding-updated', syncBranding);
    return () => window.removeEventListener('df:branding-updated', syncBranding);
  }, []);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const { currentLogin, fetchCurrentLoginInformations } = useSessionStore();

  useEffect(() => {
    fetchCurrentLoginInformations();
    profileService
      .getMyProfile()
      .then((p) => setAvatarUrl(p.avatarUrl || null))
      .catch(() => { });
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
    isGranted(PermissionNames.Pages_AuditLogs)
      ? { key: '/audit-logs', icon: <HistoryOutlined />, label: L('AuditLogs') }
      : null,
    isGranted(PermissionNames.Pages_Settings)
      ? { key: '/settings', icon: <SlidersOutlined />, label: L('SystemSettings') }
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

  return (
    <Layout className="min-h-screen bg-[#F7F7F5]">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        className="border-r border-[#E5E5E0] !bg-[#F2F2EE]"
      >
        <div className="flex h-full flex-col">
          <div
            onClick={() => navigate('/dashboard')}
            className="flex h-14 shrink-0 cursor-pointer items-center gap-3 border-b border-[#E5E5E0] px-5"
          >
            {branding.appLogoUrl ? (
              <img
                src={branding.appLogoUrl}
                alt={branding.appName}
                className="h-8 w-8 shrink-0 rounded-md border border-[#E5E5E0] bg-white object-contain p-0.5"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0F5C5C] text-white">
                <FileDoneOutlined className="text-base" />
              </div>
            )}
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="truncate text-sm font-bold tracking-tight text-[#1C1917]">
                  {branding.appName}
                </div>
                <div className="truncate text-[11px] text-[#57534E]">{L('EnterpriseApproval')}</div>
              </div>
            )}
          </div>

          <Menu
            theme="light"
            mode="inline"
            selectedKeys={[String(selectedKey)]}
            defaultOpenKeys={['system']}
            items={navItems}
            onClick={({ key }) => navigate(key)}
            className="flex-1 overflow-y-auto !border-none !bg-[#F2F2EE] px-2 py-3 font-medium"
          />

          <div className="shrink-0 border-t border-[#E5E5E0] px-4 py-3 text-[11px] text-[#57534E]">
            {collapsed ? (
              <div className="text-center font-medium text-[#1C1917]">leo11</div>
            ) : (
              <div className="space-y-0.5 text-center leading-snug">
                <div className="font-medium text-[#1C1917]">{Lf('CreatedBy', 'leo11')}</div>
                <div className="tabular-nums text-[#57534E]">{Lf('Hotline', '0965540075')}</div>
              </div>
            )}
          </div>
        </div>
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
