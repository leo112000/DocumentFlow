import React from 'react';
import { Avatar, Badge, Dropdown, Layout, Space, Tooltip, Typography, type MenuProps } from 'antd';
import {
  KeyOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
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
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  collapsed,
  onToggleCollapse,
  currentLogin,
  avatarUrl,
  onOpenProfile,
  onOpenChangePassword,
  onLogout,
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
          <div className="font-medium text-slate-800">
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
      label: L('UpdatePassword') || 'Change Password',
      onClick: onOpenChangePassword,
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
    <Header className="flex h-14 items-center justify-between border-b border-[#E5E5E0] bg-white px-6 leading-normal">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E5E0] text-[#57534E] transition hover:bg-[#EFEFEB] hover:text-[#1C1917]"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        </button>

        <span className="inline-flex items-center rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
          {currentLogin?.tenant ? `Tenant: ${currentLogin.tenant.tenancyName}` : 'Host'}
        </span>
      </div>

      <Space size="middle">
        <NotificationBell />

        {languages.length > 0 && (
          <Tooltip title={isVietnamese ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}>
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#E5E5E0] px-2.5 text-xs font-medium text-[#1C1917] transition hover:bg-[#EFEFEB]"
            >
              {isVietnamese ? (
                <svg viewBox="0 0 24 16" className="h-3.5 w-5 rounded-[2px] border border-[#E5E5E0]" aria-hidden="true">
                  <rect width="24" height="16" fill="#DA251D" />
                  <polygon
                    points="12,3.2 13.35,7.35 17.7,7.35 14.18,9.9 15.52,14.05 12,11.5 8.48,14.05 9.82,9.9 6.3,7.35 10.65,7.35"
                    fill="#FFFF00"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 16" className="h-3.5 w-5 rounded-[2px] border border-[#E5E5E0]" aria-hidden="true">
                  <rect width="24" height="16" fill="#012169" />
                  <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.8" />
                  <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.4" />
                  <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.4" />
                  <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.6" />
                </svg>
              )}
              <span className="uppercase">{isVietnamese ? 'VI' : 'EN'}</span>
            </button>
          </Tooltip>
        )}

        <Dropdown menu={{ items: userMenu }} placement="bottomRight" trigger={['click']}>
          <div className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 transition hover:bg-[#EFEFEB]">
            <Badge dot status="success" offset={[-2, 26]}>
              <Avatar
                size={32}
                src={avatarUrl || undefined}
                className="!bg-[#0F5C5C] text-xs font-semibold"
                icon={!avatarUrl && !initials ? <UserOutlined /> : undefined}
              >
                {!avatarUrl ? initials : null}
              </Avatar>
            </Badge>
            <div className="hidden text-left leading-tight sm:block">
              <Typography.Text strong className="block text-sm text-[#1C1917]">
                {currentLogin?.user?.userName || 'admin'}
              </Typography.Text>
              <Typography.Text className="block text-[11px] text-[#57534E]">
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
