import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Empty,
  Form,
  Input,
  Layout,
  List,
  Menu,
  Modal,
  Popover,
  Space,
  Tag,
  Typography,
  message,
  type MenuProps,
} from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BellOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  GlobalOutlined,
  InfoCircleOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { getAbp, isGranted, L } from '@/lib/abpUtility';
import { signalRService } from '@/lib/signalrService';
import { userService } from '@/services/abpServices';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useSessionStore } from '@/stores/useSessionStore';

const { Header, Sider, Content } = Layout;

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [changePassForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const { currentLogin, fetchCurrentLoginInformations } = useSessionStore();
  const { connected, notifications, markAsRead, markAllAsRead } = useNotificationStore();

  useEffect(() => {
    fetchCurrentLoginInformations();
    signalRService.start();
    return () => {
      signalRService.stop();
    };
  }, [fetchCurrentLoginInformations]);

  const abp = getAbp();
  const languages: Array<{ name: string; displayName: string; icon?: string }> =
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

  const navItems: MenuProps['items'] = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: L('Dashboard') || 'Dashboard',
    },
    isGranted('Pages.Users')
      ? {
          key: '/users',
          icon: <TeamOutlined />,
          label: L('Users') || 'Users',
        }
      : null,
    isGranted('Pages.Roles')
      ? {
          key: '/roles',
          icon: <SafetyCertificateOutlined />,
          label: L('Roles') || 'Roles',
        }
      : null,
    isGranted('Pages.OrganizationUnits')
      ? {
          key: '/organization-units',
          icon: <ApartmentOutlined />,
          label: L('OrganizationUnits') || 'Organization Units',
        }
      : null,
    isGranted('Pages.Tenants')
      ? {
          key: '/tenants',
          icon: <AppstoreOutlined />,
          label: L('Tenants') || 'Tenants',
        }
      : null,
    {
      key: '/about',
      icon: <InfoCircleOutlined />,
      label: L('About') || 'About',
    },
  ].filter(Boolean) as MenuProps['items'];

  const languageMenu: MenuProps['items'] = languages.map((lang) => ({
    key: lang.name,
    label: (
      <span className={lang.name === currentLang ? 'font-semibold text-indigo-600' : ''}>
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
      key: 'change-password',
      icon: <KeyOutlined />,
      label: L('UpdatePassword') || 'Change Password',
      onClick: () => {
        changePassForm.resetFields();
        setChangePassOpen(true);
      },
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: L('Logout') || 'Logout',
      onClick: logout,
    },
  ];

  const selectedKey =
    navItems?.find((item) => item && location.pathname.startsWith(String(item.key)))?.key ||
    '/dashboard';

  const initials = (
    (currentLogin?.user?.name?.[0] || '') + (currentLogin?.user?.surname?.[0] || '')
  ).toUpperCase() || 'A';

  return (
    <Layout className="min-h-screen">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        className="!bg-slate-900 shadow-lg"
      >
        <div
          onClick={() => navigate('/dashboard')}
          className="flex h-16 cursor-pointer items-center gap-3 border-b border-slate-800 px-5"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <FileDoneOutlined className="text-lg" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="truncate text-base font-bold tracking-tight text-white">
                DocumentFlow
              </div>
              <div className="truncate text-[11px] text-slate-400">
                Approval &amp; Workflow
              </div>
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
        <Header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </button>

            <Tag color={currentLogin?.tenant ? 'blue' : 'purple'} className="!m-0 rounded-full px-3 py-0.5 text-xs font-medium">
              {currentLogin?.tenant ? `Tenant: ${currentLogin.tenant.tenancyName}` : 'Host'}
            </Tag>
          </div>

          <Space size="middle">
            <Popover
              trigger="click"
              placement="bottomRight"
              content={
                <div className="w-80">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">Notifications</span>
                      <Tag color={connected ? 'green' : 'default'} className="!m-0 text-[10px]">
                        {connected ? 'Live' : 'Offline'}
                      </Tag>
                    </div>
                    {notifications.some((n) => !n.read) && (
                      <Button type="link" size="small" onClick={markAllAsRead}>
                        Mark all read
                      </Button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <Empty description="No notifications" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <List
                      size="small"
                      className="max-h-72 overflow-y-auto"
                      dataSource={notifications}
                      renderItem={(item) => (
                        <List.Item
                          onClick={() => markAsRead(item.id)}
                          className={`cursor-pointer rounded-lg px-2 ${!item.read ? 'bg-indigo-50/70' : ''}`}
                        >
                          <List.Item.Meta
                            title={<span className="text-xs font-semibold text-slate-800">{item.title}</span>}
                            description={
                              <div className="text-xs text-slate-500">
                                <div>{item.message}</div>
                                <div className="mt-0.5 text-[10px] text-slate-400">{item.createdAt}</div>
                              </div>
                            }
                          />
                        </List.Item>
                      )}
                    />
                  )}
                </div>
              }
            >
              <Badge count={notifications.filter((n) => !n.read).length} size="small">
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <BellOutlined />
                </button>
              </Badge>
            </Popover>

            {languages.length > 0 && (
              <Dropdown menu={{ items: languageMenu }} placement="bottomRight">
                <button
                  type="button"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <GlobalOutlined className="text-slate-500" />
                  <span className="uppercase">{currentLang}</span>
                </button>
              </Dropdown>
            )}

            <Dropdown menu={{ items: userMenu }} placement="bottomRight" trigger={['click']}>
              <div className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-slate-100">
                <Badge dot status="success" offset={[-2, 28]}>
                  <Avatar className="!bg-indigo-600 font-semibold" icon={!initials && <UserOutlined />}>
                    {initials}
                  </Avatar>
                </Badge>
                <div className="hidden text-left leading-tight sm:block">
                  <Typography.Text strong className="block text-sm text-slate-800">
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

        <Content className="p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </Content>
      </Layout>

      <Modal
        title={L('UpdatePassword') || 'Change Password'}
        open={changePassOpen}
        onCancel={() => setChangePassOpen(false)}
        confirmLoading={changingPass}
        destroyOnClose
        onOk={async () => {
          const values = await changePassForm.validateFields();
          setChangingPass(true);
          try {
            await userService.changePassword({
              currentPassword: values.currentPassword,
              newPassword: values.newPassword,
            });
            message.success(L('SavedSuccessfully') || 'Password changed successfully');
            setChangePassOpen(false);
          } finally {
            setChangingPass(false);
          }
        }}
      >
        <Form form={changePassForm} layout="vertical" className="mt-2">
          <Form.Item
            name="currentPassword"
            label={L('CurrentPassword') || 'Current Password'}
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label={L('NewPassword') || 'New Password'}
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="confirmNewPassword"
            label={L('ConfirmNewPassword') || 'Confirm New Password'}
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Required' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(L('PasswordsDoNotMatch') || 'Passwords do not match'));
                },
              }),
            ]}
          >
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};

export default AppLayout;
