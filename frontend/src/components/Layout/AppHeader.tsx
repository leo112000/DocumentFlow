import React from 'react';
import { Avatar, Badge, Dropdown, Layout, Space, Tag, Typography, type MenuProps } from 'antd';
import {
  GlobalOutlined,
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

  const handleChangeLanguage = async (languageName: string) => {
    await userService.changeLanguage(languageName);
    abp.utils.setCookieValue(
      'Abp.Localization.CultureName',
      languageName,
      new Date(Date.now() + 5 * 365 * 86400000),
      abp.appPath
    );
    window.location.reload();
  };

  const languageMenu: MenuProps['items'] = languages.map((lang) => ({
    key: lang.name,
    label: (
      <span className={lang.name === currentLang ? 'font-semibold text-[#0F5C5C]' : ''}>
        {lang.displayName}
      </span>
    ),
    onClick: () => handleChangeLanguage(lang.name),
  }));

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
          <Dropdown menu={{ items: languageMenu }} placement="bottomRight">
            <button
              type="button"
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#E5E5E0] px-2.5 text-xs font-medium text-[#57534E] transition hover:bg-[#EFEFEB] hover:text-[#1C1917]"
            >
              <GlobalOutlined className="text-[#A8A29E]" />
              <span className="uppercase">{currentLang}</span>
            </button>
          </Dropdown>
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
