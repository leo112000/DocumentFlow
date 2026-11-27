import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { isGranted, L } from '@/lib/abpUtility';
import { type UserDto, userService } from '@/services/abpServices';
import { useUserStore } from '@/stores/useUserStore';

export const UsersPage: React.FC = () => {
  const {
    users,
    roles,
    loading,
    fetchUsers,
    fetchRoles,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    toggleUserActive,
  } = useUserStore();
  const canActivate = isGranted('Pages.Users.Activation');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetForm] = Form.useForm();

  const loadData = useCallback(() => {
    fetchUsers({
      skipCount: (page - 1) * pageSize,
      maxResultCount: pageSize,
      keyword: keyword || undefined,
    });
  }, [fetchUsers, keyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = async () => {
    setEditingId(null);
    await fetchRoles();
    form.resetFields();
    form.setFieldsValue({ isActive: true, roleNames: [] });
    setModalOpen(true);
  };

  const openEditModal = async (id: number) => {
    setEditingId(id);
    await fetchRoles();
    const user = await getUser(id);
    form.setFieldsValue({
      ...user,
      roleNames: user.roleNames || [],
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = {
        userName: values.userName,
        name: values.name,
        surname: values.surname,
        emailAddress: values.emailAddress,
        isActive: Boolean(values.isActive),
        roleNames: values.roleNames || [],
        ...(editingId ? { id: editingId } : { password: values.password }),
      };
      if (editingId) {
        await updateUser(payload);
        message.success('User updated');
      } else {
        await createUser(payload);
        message.success('User created');
      }
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<UserDto> = [
    {
      title: L('UserName') || 'Username',
      dataIndex: 'userName',
      key: 'userName',
      render: (text) => <span className="font-medium text-slate-800">{text}</span>,
    },
    {
      title: L('FullName') || 'Full Name',
      dataIndex: 'fullName',
      key: 'fullName',
    },
    {
      title: L('EmailAddress') || 'Email',
      dataIndex: 'emailAddress',
      key: 'emailAddress',
      className: 'text-slate-600',
    },
    {
      title: L('IsActive') || 'Status',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 120,
      render: (active: boolean, record) =>
        canActivate ? (
          <Switch
            size="small"
            checked={active}
            onChange={async (checked) => {
              await toggleUserActive(record.id, checked);
              message.success(checked ? 'User activated' : 'User deactivated');
            }}
          />
        ) : (
          <Tag color={active ? 'green' : 'red'} className="rounded-full">
            {active ? L('Yes') || 'Active' : L('No') || 'Inactive'}
          </Tag>
        ),
    },
    {
      title: L('Actions') || 'Actions',
      key: 'actions',
      width: 140,
      align: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title={L('Edit') || 'Edit'}>
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record.id)}
            />
          </Tooltip>
          <Tooltip title={L('ResetPassword') || 'Reset Password'}>
            <Button
              type="text"
              size="small"
              icon={<KeyOutlined />}
              onClick={() => {
                resetForm.resetFields();
                setResetTarget(record);
              }}
            />
          </Tooltip>
          <Popconfirm
            title="Delete this user?"
            onConfirm={async () => {
              await deleteUser(record.id);
              message.success('User deleted');
            }}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card className="rounded-xl border-slate-200 shadow-sm">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Typography.Title level={4} className="!mb-0.5">
            {L('Users') || 'Users'}
          </Typography.Title>
          <Typography.Text className="text-xs text-slate-500">
            Manage system accounts, status, and assigned roles
          </Typography.Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input.Search
            allowClear
            placeholder={L('SearchWithThreeDot') || 'Search users...'}
            onSearch={(val) => {
              setPage(1);
              setKeyword(val);
            }}
            className="w-60"
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} className="!bg-indigo-600">
            {L('CreateNewUser') || 'New User'}
          </Button>
        </div>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={users.items}
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total: users.totalCount,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        title={editingId ? L('EditUser') || 'Edit User' : L('CreateNewUser') || 'Create User'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        destroyOnClose
        width={560}
      >
        <Form form={form} layout="vertical" className="mt-2">
          <Tabs
            items={[
              {
                key: 'details',
                label: L('UserDetails') || 'User Details',
                children: (
                  <>
                    <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                      <Form.Item
                        name="name"
                        label={L('Name') || 'First Name'}
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <Input />
                      </Form.Item>
                      <Form.Item
                        name="surname"
                        label={L('Surname') || 'Last Name'}
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <Input />
                      </Form.Item>
                    </div>
                    <Form.Item
                      name="userName"
                      label={L('UserName') || 'Username'}
                      rules={[{ required: true, message: 'Required' }]}
                    >
                      <Input />
                    </Form.Item>
                    <Form.Item
                      name="emailAddress"
                      label={L('EmailAddress') || 'Email'}
                      rules={[
                        { required: true, message: 'Required' },
                        { type: 'email', message: 'Invalid email' },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                    {!editingId && (
                      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                        <Form.Item
                          name="password"
                          label={L('Password') || 'Password'}
                          rules={[{ required: true, message: 'Required' }]}
                        >
                          <Input.Password />
                        </Form.Item>
                        <Form.Item
                          name="confirmPassword"
                          label={L('ConfirmPassword') || 'Confirm Password'}
                          dependencies={['password']}
                          rules={[
                            { required: true, message: 'Required' },
                            ({ getFieldValue }) => ({
                              validator(_, value) {
                                if (!value || getFieldValue('password') === value) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('Passwords do not match'));
                              },
                            }),
                          ]}
                        >
                          <Input.Password />
                        </Form.Item>
                      </div>
                    )}
                    <Form.Item name="isActive" valuePropName="checked">
                      <Checkbox>{L('IsActive') || 'Active'}</Checkbox>
                    </Form.Item>
                  </>
                ),
              },
              {
                key: 'roles',
                label: L('Roles') || 'Roles',
                forceRender: true,
                children: (
                  <Form.Item name="roleNames">
                    <Checkbox.Group className="grid grid-cols-2 gap-2">
                      {roles.map((r) => (
                        <Checkbox key={r.normalizedName} value={r.normalizedName}>
                          {r.displayName}
                        </Checkbox>
                      ))}
                    </Checkbox.Group>
                  </Form.Item>
                ),
              },
            ]}
          />
        </Form>
      </Modal>

      <Modal
        title={`${L('ResetPassword') || 'Reset Password'} — ${resetTarget?.userName || ''}`}
        open={Boolean(resetTarget)}
        onCancel={() => setResetTarget(null)}
        confirmLoading={resetting}
        destroyOnClose
        onOk={async () => {
          if (!resetTarget) return;
          const values = await resetForm.validateFields();
          setResetting(true);
          try {
            await userService.resetPassword({
              adminPassword: values.adminPassword,
              userId: resetTarget.id,
              newPassword: values.newPassword,
            });
            message.success(L('SavedSuccessfully') || 'Password reset successfully');
            setResetTarget(null);
          } finally {
            setResetting(false);
          }
        }}
      >
        <Form form={resetForm} layout="vertical" className="mt-2">
          <Form.Item
            name="adminPassword"
            label={L('AdminPassword') || 'Your Admin Password'}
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
    </Card>
  );
};

export default UsersPage;
