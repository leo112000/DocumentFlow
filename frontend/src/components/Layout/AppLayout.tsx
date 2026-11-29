import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Drawer, Layout, Menu, type MenuProps } from 'antd';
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
import MobileAdaptiveNav from '@/components/Layout/MobileAdaptiveNav';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
  const revokeAllSessions = useAuthStore((s) => s.revokeAllSessions);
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
      ? { key: '/pending-tasks', icon: <InboxOutlined />, label: L('PendingTasksTitle') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Documents)
      ? { key: '/documents', icon: <FileTextOutlined />, label: L('Documents') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Delegations)
      ? { key: '/delegations', icon: <SwapOutlined />, label: L('Delegations') }
      : null,
    isGranted(PermissionNames.DocumentFlow_Templates)
      ? { key: '/templates', icon: <FileDoneOutlined />, label: L('TemplatesAndWorkflows') }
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
    <Layout className="min-h-screen bg-[#F8FAFC]">
      <Sider
        trigger={null}
        collapsible
        breakpoint="lg"
        onBreakpoint={(broken) => setCollapsed(broken)}
        collapsed={collapsed}
        width={240}
        collapsedWidth={80}
        className="hidden border-r border-slate-200/80 !bg-white md:block"
      >
        <div className="flex h-full flex-col">
          <div
            onClick={() => navigate('/dashboard')}
            className="flex h-[52px] shrink-0 cursor-pointer items-center gap-3 px-5 border-b border-slate-200/80"
          >
            {branding.appLogoUrl ? (
              <img
                src={branding.appLogoUrl}
                alt={branding.appName}
                className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/30">
                <FileDoneOutlined className="text-base" />
              </div>
            )}
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="truncate text-sm font-bold tracking-tight text-slate-900">
                  {branding.appName}
                </div>
                <div className="truncate text-[11px] text-slate-500">{L('EnterpriseApproval')}</div>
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
            className="flex-1 overflow-y-auto !border-none !bg-transparent px-2 py-2 font-medium"
          />

          <div className="shrink-0 border-t border-slate-200/80 px-4 py-3 text-[11px] text-slate-500">
            {collapsed ? (
              <div className="text-center font-medium text-slate-700">DF v1.2</div>
            ) : (
              <div className="space-y-0.5 text-center leading-snug">
                <div className="font-semibold text-slate-700">{Lf('CreatedBy', 'leo11')} · v1.2.0</div>
                <div className="tabular-nums text-sky-600">{Lf('Hotline', '0965540075')}</div>
              </div>
            )}
          </div>
        </div>
      </Sider>

      <Layout className="min-w-0 bg-[#F8FAFC]">
        <AppHeader
          collapsed={collapsed}
          onToggleCollapse={() => {
            if (window.innerWidth < 768) {
              setMobileMenuOpen((v) => !v);
            } else {
              setCollapsed((c) => !c);
            }
          }}
          currentLogin={currentLogin}
          avatarUrl={avatarUrl}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenChangePassword={() => setChangePassOpen(true)}
          onLogout={logout}
          onRevokeAllSessions={revokeAllSessions}
        />

        <Content className="min-w-0 px-2.5 py-2.5 pb-20 sm:p-4 md:pb-4">
          <div className="max-w-full overflow-x-hidden">
            <Outlet />
          </div>
        </Content>
      </Layout>

      {/* Mobile Slide-out Navbar Navigation Drawer (290px theo chuẩn thiết kế) */}
      <Drawer
        placement="left"
        width={290}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#ffffff' } }}
        title={
          <div className="flex items-center gap-2.5">
            {branding.appLogoUrl ? (
              <img
                src={branding.appLogoUrl}
                alt={branding.appName}
                className="h-8 w-8 rounded-lg border border-slate-200 object-contain p-0.5"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/30">
                <FileDoneOutlined className="text-base" />
              </div>
            )}
            <span className="truncate text-base font-bold text-sky-600">{branding.appName}</span>
          </div>
        }
      >
        <Menu
          theme="light"
          mode="inline"
          selectedKeys={[String(selectedKey)]}
          defaultOpenKeys={['system']}
          items={navItems}
          onClick={({ key }) => {
            setMobileMenuOpen(false);
            navigate(key);
          }}
          className="flex-1 overflow-y-auto !border-none !bg-transparent px-2 py-2 font-medium"
        />
        <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 py-3.5 text-center text-xs text-slate-500">
          <div className="font-semibold text-slate-700">{Lf('CreatedBy', 'leo11')} · Phiên bản v1.2.0</div>
          <div className="tabular-nums mt-0.5 text-sky-600 font-medium">{Lf('Hotline', '0965540075')}</div>
        </div>
      </Drawer>

      <MobileAdaptiveNav
        isDrawerOpen={mobileMenuOpen}
        onCloseDrawer={() => setMobileMenuOpen(false)}
      />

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
