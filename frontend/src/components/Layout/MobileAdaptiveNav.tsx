import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Drawer, Tooltip } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  HistoryOutlined,
  InboxOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  SwapOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useSmartScroll } from '@/hooks/useSmartScroll';
import { PermissionNames } from '@/lib/appconst';
import { getAbp, isGranted, L } from '@/lib/abpUtility';

export interface MobileAdaptiveNavProps {
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

interface NavTabItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  visible: boolean;
  onSelect: () => void;
}

export const MobileAdaptiveNav: React.FC<MobileAdaptiveNavProps> = ({
  isDrawerOpen,
  onCloseDrawer,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const scrollVisible = useSmartScroll({
    threshold: 40,
    forceShow: false,
  });

  const canDocs = isGranted(PermissionNames.DocumentFlow_Documents);
  const canCreateDoc = isGranted(PermissionNames.DocumentFlow_Documents_Create);
  const canDelegations = isGranted(PermissionNames.DocumentFlow_Delegations);
  const canTemplates = isGranted(PermissionNames.DocumentFlow_Templates);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const isVi = (getAbp()?.localization?.currentLanguage?.name || 'en')
    .toLowerCase()
    .startsWith('vi');

  const tabs: NavTabItem[] = [
    {
      key: 'dashboard',
      label: isVi ? 'Tổng quan' : 'Home',
      icon: <DashboardOutlined />,
      active: isActive('/dashboard'),
      visible: true,
      onSelect: () => navigate('/dashboard'),
    },
    {
      key: 'pending-tasks',
      label: isVi ? 'Xử lý' : 'Tasks',
      icon: <InboxOutlined />,
      active: isActive('/pending-tasks'),
      visible: canDocs,
      onSelect: () => navigate('/pending-tasks'),
    },
    {
      key: 'actions',
      label: isVi ? 'Tác vụ' : 'Actions',
      icon: <SwapOutlined />,
      active: quickOpen,
      visible: true,
      onSelect: () => setQuickOpen(true),
    },
    {
      key: 'documents',
      label: isVi ? 'Hồ sơ' : 'Docs',
      icon: <FileTextOutlined />,
      active: isActive('/documents'),
      visible: canDocs,
      onSelect: () => navigate('/documents'),
    },
    {
      key: 'all',
      label: isVi ? 'Tất cả' : 'All',
      icon: <AppstoreOutlined />,
      active: moreOpen,
      visible: true,
      onSelect: () => setMoreOpen(true),
    },
  ];

  const moreLinks = [
    canTemplates && { path: '/templates', icon: <FileDoneOutlined />, label: L('TemplatesAndWorkflows') },
    isGranted(PermissionNames.Pages_Users) && { path: '/users', icon: <TeamOutlined />, label: L('Users') || 'Users' },
    isGranted(PermissionNames.Pages_Roles) && { path: '/roles', icon: <SafetyCertificateOutlined />, label: L('Roles') || 'Roles' },
    isGranted(PermissionNames.Pages_OrganizationUnits) && { path: '/organization-units', icon: <ApartmentOutlined />, label: L('OrganizationUnits') },
    isGranted(PermissionNames.Pages_Tenants) && { path: '/tenants', icon: <AppstoreOutlined />, label: L('Tenants') || 'Tenants' },
    isGranted(PermissionNames.Pages_AuditLogs) && { path: '/audit-logs', icon: <HistoryOutlined />, label: L('AuditLogs') },
    isGranted(PermissionNames.Pages_Settings) && { path: '/settings', icon: <SlidersOutlined />, label: L('SystemSettings') },
  ].filter(Boolean) as Array<{ path: string; icon: React.ReactNode; label: string }>;

  const showHorizontalBar = !isDrawerOpen && !quickOpen && !moreOpen && scrollVisible;

  return (
    <>
      {/* TRẠNG THÁI 1: Thanh đáy ngang (khi Drawer đóng) */}
      <nav
        aria-label="Mobile bottom navigation"
        style={{ paddingBottom: 'max(calc(env(safe-area-inset-bottom, 0px) - 16px), 8px)' }}
        className={`fixed inset-x-0 bottom-0 z-40 w-full border-t border-slate-200/80 bg-white/95 px-1 pt-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.06)] backdrop-blur-lg transition-all duration-300 ease-in-out md:hidden ${
          showHorizontalBar
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-full opacity-0'
        }`}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          {tabs.map((tab) =>
            tab.visible ? (
              <button
                key={tab.key}
                type="button"
                onClick={tab.onSelect}
                className={`flex min-h-[44px] w-full appearance-none flex-col items-center justify-center gap-1 border-0 bg-transparent p-0 text-[10px] font-semibold leading-none outline-none transition-transform active:scale-95 ${
                  tab.active
                    ? 'text-sky-600 font-bold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="text-[19px] leading-none">{tab.icon}</span>
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            ) : (
              <div key={tab.key} />
            )
          )}
        </div>
      </nav>

      {/* TRẠNG THÁI 2: Thanh Dock dọc nổi bên phải (khi Drawer mở) */}
      <aside
        aria-label="Mobile floating dock"
        className={`fixed right-3 bottom-8 z-[1100] w-[52px] rounded-full border border-slate-200/80 bg-white/95 shadow-[0_20px_50px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.04] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:hidden ${
          isDrawerOpen
            ? 'pointer-events-auto translate-x-0 scale-100 opacity-100'
            : 'pointer-events-none translate-x-12 scale-90 opacity-0'
        }`}
      >
        <div className="flex flex-col items-center gap-2.5 px-1.5 py-2.5">
          {tabs.map((tab) =>
            tab.visible ? (
              <Tooltip key={tab.key} title={tab.label} placement="left">
                <button
                  type="button"
                  aria-label={tab.label}
                  onClick={() => {
                    onCloseDrawer();
                    tab.onSelect();
                  }}
                  className={`flex h-10 w-10 appearance-none items-center justify-center rounded-full border-0 p-0 text-[18px] outline-none transition-all active:scale-95 ${
                    tab.active
                      ? 'scale-105 bg-gradient-to-tr from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/30'
                      : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                </button>
              </Tooltip>
            ) : null
          )}
        </div>
      </aside>

      {/* Quick Action Bottom Sheet */}
      <Drawer
        placement="bottom"
        height="auto"
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title={L('Actions')}
        styles={{ body: { backgroundColor: '#ffffff' } }}
      >
        <div className="grid grid-cols-2 gap-3 pb-2">
          {canCreateDoc && (
            <button
              type="button"
              onClick={() => {
                setQuickOpen(false);
                navigate('/documents');
              }}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs font-semibold text-sky-700 transition-transform active:scale-95"
            >
              <PlusOutlined className="text-lg" />
              <span>{L('CreateDocument')}</span>
            </button>
          )}
          {canDelegations && (
            <button
              type="button"
              onClick={() => {
                setQuickOpen(false);
                navigate('/delegations');
              }}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-700 transition-transform active:scale-95"
            >
              <SwapOutlined className="text-lg text-sky-600" />
              <span>{L('Delegations')}</span>
            </button>
          )}
        </div>
      </Drawer>

      {/* More Menu Bottom Drawer */}
      <Drawer
        placement="bottom"
        height="auto"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={L('SystemManagement')}
      >
        <div className="grid grid-cols-2 gap-2.5 pb-2">
          {moreLinks.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                navigate(item.path);
              }}
              className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-transform active:scale-95 ${
                isActive(item.path)
                  ? 'border-[#00A76F]/30 bg-[#EBF8F2] text-[#00A76F]'
                  : 'border-[#E5E7EB] bg-white text-[#1C252E]'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </Drawer>
    </>
  );
};

export default MobileAdaptiveNav;
