import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Checkbox, Form, Input, Modal, Tag, Typography, message } from 'antd';
import { LockOutlined, SwapOutlined, UserOutlined } from '@ant-design/icons';
import { getAbp, L } from '@/lib/abpUtility';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSessionStore } from '@/stores/useSessionStore';

export const LoginPage: React.FC = () => {
  const [tenantModalOpen, setTenantModalOpen] = useState(false);
  const [tenancyInput, setTenancyInput] = useState('');
  const [tenantLoading, setTenantLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading, changeTenant, isAuthenticated } = useAuthStore();
  const { currentLogin, fetchCurrentLoginInformations } = useSessionStore();

  useEffect(() => {
    fetchCurrentLoginInformations();
  }, [fetchCurrentLoginInformations]);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const abp = getAbp();
  const isMultiTenancyEnabled = Boolean(abp?.multiTenancy?.isEnabled);

  const handleLogin = async (values: { username: string; password: string; rememberMe: boolean }) => {
    try {
      await login(values.username, values.password, values.rememberMe);
      const from = (location.state as any)?.from?.pathname || '/dashboard';
      window.location.href = from === '/' ? '/dashboard' : from;
    } catch {
      // Error modal handled by httpService interceptor
    }
  };

  const handleChangeTenant = async () => {
    setTenantLoading(true);
    try {
      const res = await changeTenant(tenancyInput);
      if (res.ok) {
        setTenantModalOpen(false);
        window.location.reload();
      } else if (res.message) {
        message.error(res.message);
      }
    } finally {
      setTenantLoading(false);
    }
  };

  return (
    <Card className="rounded-2xl border-0 shadow-2xl">
      <div className="mb-6 text-center">
        <Typography.Title level={3} className="!mb-1 !text-slate-800">
          {L('LogIn') || 'Sign in'}
        </Typography.Title>
        <Typography.Text className="text-sm text-slate-500">
          Sign in to manage documents, forms &amp; approvals
        </Typography.Text>
      </div>

      {isMultiTenancyEnabled && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="text-sm text-slate-600">
            Tenant:{' '}
            <Tag color={currentLogin?.tenant ? 'blue' : 'purple'} className="!ml-1">
              {currentLogin?.tenant ? currentLogin.tenant.tenancyName : 'Not selected (Host)'}
            </Tag>
          </div>
          <Button
            type="link"
            size="small"
            icon={<SwapOutlined />}
            onClick={() => {
              setTenancyInput(currentLogin?.tenant?.tenancyName || '');
              setTenantModalOpen(true);
            }}
          >
            {L('Change') || 'Change'}
          </Button>
        </div>
      )}

      <Form
        layout="vertical"
        initialValues={{ rememberMe: true }}
        onFinish={handleLogin}
        requiredMark={false}
      >
        <Form.Item
          name="username"
          label={L('UserNameOrEmail') || 'Username or Email'}
          rules={[{ required: true, message: 'Please enter your username or email' }]}
        >
          <Input
            size="large"
            prefix={<UserOutlined className="text-slate-400" />}
            placeholder="admin"
            autoComplete="username"
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={L('Password') || 'Password'}
          rules={[{ required: true, message: 'Please enter your password' }]}
        >
          <Input.Password
            size="large"
            prefix={<LockOutlined className="text-slate-400" />}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </Form.Item>

        <div className="mb-4 flex items-center justify-between">
          <Form.Item name="rememberMe" valuePropName="checked" noStyle>
            <Checkbox>{L('RememberMe') || 'Remember me'}</Checkbox>
          </Form.Item>
        </div>

        <Button
          type="primary"
          htmlType="submit"
          size="large"
          block
          loading={loading}
          className="!h-11 !rounded-xl !bg-indigo-600 font-semibold hover:!bg-indigo-700"
        >
          {L('LogIn') || 'Sign in'}
        </Button>
      </Form>

      <Modal
        title={L('ChangeTenant') || 'Change Tenant'}
        open={tenantModalOpen}
        onCancel={() => setTenantModalOpen(false)}
        onOk={handleChangeTenant}
        confirmLoading={tenantLoading}
        okText={L('Save') || 'Apply'}
      >
        <p className="mb-2 text-sm text-slate-500">
          Leave empty to switch to <strong>Host</strong>, or enter a tenancy name (e.g. <code>Default</code>).
        </p>
        <Input
          placeholder={L('TenancyName') || 'Tenancy name'}
          value={tenancyInput}
          onChange={(e) => setTenancyInput(e.target.value)}
          onPressEnter={handleChangeTenant}
        />
      </Modal>
    </Card>
  );
};

export default LoginPage;
