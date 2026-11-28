import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Drawer } from 'antd';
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
import { isGranted, L } from '@/lib/abpUtility';

export const MobileBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const visible = useSmartScroll({ threshold: 40, forceShow: quickOpen || moreOpen });

  const canDocs = isGranted(PermissionNames.DocumentFlow_Documents);
  const canCreateDoc = isGranted(PermissionNames.DocumentFlow_Documents_Create);
  const canDelegations = isGranted(PermissionNames.DocumentFlow_Delegations);
  const canTemplates = isGranted(PermissionNames.DocumentFlow_Templates);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const moreLinks = [
    canTemplates && { path: '/templates', icon: <FileDoneOutlined />, label: L('TemplatesAndWorkflows') },
    canDelegations && { path: '/delegations', icon: <SwapOutlined />, label: L('Delegations') },
    isGranted(PermissionNames.Pages_Users) && { path: '/users', icon: <TeamOutlined />, label: L('Users') || 'Users' },
    isGranted(PermissionNames.Pages_Roles) && { path: '/roles', icon: <SafetyCertificateOutlined />, label: L('Roles') || 'Roles' },
    isGranted(PermissionNames.Pages_OrganizationUnits) && { path: '/organization-units', icon: <ApartmentOutlined />, label: L('OrganizationUnits') },
    isGranted(PermissionNames.Pages_Tenants) && { path: '/tenants', icon: <AppstoreOutlined />, label: L('Tenants') || 'Tenants' },
    isGranted(PermissionNames.Pages_AuditLogs) && { path: '/audit-logs', icon: <HistoryOutlined />, label: L('AuditLogs') },
    isGranted(PermissionNames.Pages_Settings) && { path: '/settings', icon: <SlidersOutlined />, label: L('SystemSettings') },
  ].filter(Boolean) as Array<{ path: string; icon: React.ReactNode; label: string }>;

  const navTabClass = (active: boolean) =>
    `flex min-h-[48px] w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] leading-none transition-transform active:scale-95 ${
      active ? 'font-semibold text-[#00A76F]' : 'font-normal text-[#637381]'
    }`;

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        style={{ paddingBottom: 'max(calc(env(safe-area-inset-bottom, 0px) - 16px), 8px)' }}
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-[#E5E7EB] bg-white/95 px-2 pt-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-lg transition-all duration-300 md:hidden ${
          visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        }`}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className={navTabClass(isActive('/dashboard'))}
          >
            <DashboardOutlined className="text-[19px]" />
            <span className="max-w-full truncate">{L('Dashboard') || 'Trang chủ'}</span>
          </button>

          {canDocs ? (
            <button
              type="button"
              onClick={() => navigate('/pending-tasks')}
              className={navTabClass(isActive('/pending-tasks'))}
            >
              <InboxOutlined className="text-[19px]" />
              <span className="max-w-full truncate">{L('PendingTasksTitle')}</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className={navTabClass(quickOpen)}
          >
            <SwapOutlined className="text-[19px]" />
            <span className="max-w-full truncate">{L('Actions') || 'Tác nghiệp'}</span>
          </button>

          {canDocs ? (
            <button
              type="button"
              onClick={() => navigate('/documents')}
              className={navTabClass(isActive('/documents'))}
            >
              <FileTextOutlined className="text-[19px]" />
              <span className="max-w-full truncate">{L('Documents')}</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={navTabClass(moreOpen)}
          >
            <AppstoreOutlined className="text-[19px]" />
            <span className="max-w-full truncate">{L('AllLogs') === 'Tất cả' ? 'Tất cả' : 'All'}</span>
          </button>
        </div>
      </nav>

      {/* Quick Action Bottom Sheet */}
      <Drawer
        placement="bottom"
        height="auto"
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title={L('Actions')}
      >
        <div className="grid grid-cols-2 gap-3 pb-2">
          {canCreateDoc && (
            <button
              type="button"
              onClick={() => {
                setQuickOpen(false);
                navigate('/documents');
              }}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#EBF8F2] p-3 text-xs font-semibold text-[#007867] transition-transform active:scale-95"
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
              className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs font-semibold text-[#1C252E] transition-transform active:scale-95"
            >
              <SwapOutlined className="text-lg text-[#00A76F]" />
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

export default MobileBottomNav;
