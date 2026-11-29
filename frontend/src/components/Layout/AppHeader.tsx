import React from 'react';
import { Avatar, Badge, Dropdown, Layout, Space, Tooltip, Typography, type MenuProps } from 'antd';
import {
  KeyOutlined,
  LogoutOutlined,
  MenuOutlined,
  SafetyOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { getAbp, L } from '@/lib/abpUtility';
import { type GetCurrentLoginInformationsOutput, userService } from '@/services/abpServices';
import NotificationBell from '@/components/Layout/NotificationBell';

const { Header } = Layout;

interface AppHeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  currentLogin: GetCurrentLoginInformationsOutput | null;
  avatarUrl?: string | null;
  onOpenProfile: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  onRevokeAllSessions: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  collapsed,
  onToggleCollapse,
  currentLogin,
  avatarUrl,
  onOpenProfile,
  onOpenChangePassword,
  onLogout,
  onRevokeAllSessions,
}) => {
  const abp = getAbp();
  const languages: Array<{ name: string; displayName: string }> =
    abp?.localization?.languages?.filter((l: any) => !l.isDisabled) || [];
  const currentLang = abp?.localization?.currentLanguage?.name || 'en';

  const isVietnamese = currentLang.toLowerCase().startsWith('vi');
  const nextLang = isVietnamese ? 'en' : 'vi';

  const handleToggleLanguage = async () => {
    await userService.changeLanguage(nextLang);
    abp.utils.setCookieValue(
      'Abp.Localization.CultureName',
      nextLang,
      new Date(Date.now() + 5 * 365 * 86400000),
      abp.appPath
    );
    window.location.reload();
  };

  const userMenu: MenuProps['items'] = [
    {
      key: 'profile-info',
      disabled: true,
      label: (
        <div className="py-1">
          <div className="font-semibold text-slate-900">
            {currentLogin?.user?.name} {currentLogin?.user?.surname}
          </div>
          <div className="text-xs text-slate-500">{currentLogin?.user?.emailAddress}</div>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'my-profile',
      icon: <UserOutlined />,
      label: L('MyProfile'),
      onClick: onOpenProfile,
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: L('ChangePassword') || L('UpdatePassword') || 'Đổi mật khẩu',
      onClick: onOpenChangePassword,
    },
    {
      key: 'revoke-all-sessions',
      icon: <SafetyOutlined />,
      label: 'Đăng xuất mọi thiết bị',
      onClick: onRevokeAllSessions,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: L('Logout') || 'Logout',
      onClick: onLogout,
    },
  ];

  const initials =
    ((currentLogin?.user?.name?.[0] || '') + (currentLogin?.user?.surname?.[0] || '')).toUpperCase() || 'A';

  return (
    <Header className="sticky top-0 z-40 flex h-[46px] sm:h-[52px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 leading-normal backdrop-blur-md shadow-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Toggle sidebar"
        >
          <MenuOutlined className="text-[15px] sm:text-base" />
        </button>

        <span className="inline-flex max-w-[105px] items-center truncate rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 sm:max-w-none sm:px-2.5 sm:text-xs">
          {currentLogin?.tenant ? currentLogin.tenant.tenancyName : 'Host'}
        </span>
      </div>

      <Space size="small" className="shrink-0 sm:gap-2">
        <NotificationBell />

        {languages.length > 0 && (
          <Tooltip title={isVietnamese ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}>
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2 sm:px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {isVietnamese ? (
                <svg viewBox="0 0 24 16" className="h-3.5 w-5 rounded-[2px] border border-slate-200" aria-hidden="true">
                  <rect width="24" height="16" fill="#DA251D" />
                  <polygon
                    points="12,3.2 13.35,7.35 17.7,7.35 14.18,9.9 15.52,14.05 12,11.5 8.48,14.05 9.82,9.9 6.3,7.35 10.65,7.35"
                    fill="#FFFF00"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 16" className="h-3.5 w-5 rounded-[2px] border border-slate-200" aria-hidden="true">
                  <rect width="24" height="16" fill="#012169" />
                  <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.8" />
                  <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.4" />
                  <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.4" />
                  <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.6" />
                </svg>
              )}
              <span className="uppercase text-[11px] sm:text-xs">{isVietnamese ? 'VI' : 'EN'}</span>
            </button>
          </Tooltip>
        )}

        <Dropdown menu={{ items: userMenu }} placement="bottomRight" trigger={['click']}>
          <div className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-slate-100 sm:px-2">
            <Badge dot status="success" offset={[-2, 26]}>
              <Avatar
                size={30}
                src={avatarUrl || undefined}
                className="!bg-gradient-to-tr !from-sky-500 !to-blue-600 text-xs font-bold text-white shadow-sm ring-2 ring-sky-400/40"
                icon={!avatarUrl && !initials ? <UserOutlined /> : undefined}
              >
                {!avatarUrl ? initials : null}
              </Avatar>
            </Badge>
            <div className="hidden text-left leading-tight sm:block">
              <Typography.Text strong className="block text-sm text-slate-900">
                {currentLogin?.user?.userName || 'admin'}
              </Typography.Text>
              <Typography.Text className="block text-[11px] text-slate-500">
                {currentLogin?.user?.emailAddress || ''}
              </Typography.Text>
            </div>
          </div>
        </Dropdown>
      </Space>
    </Header>
  );
};

export default AppHeader;
