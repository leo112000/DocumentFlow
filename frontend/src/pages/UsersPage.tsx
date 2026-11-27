import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Switch, Table, Tag, Tooltip, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ResetPasswordModal from '@/components/Users/ResetPasswordModal';
import UserFormModal from '@/components/Users/UserFormModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import type { UserDto } from '@/services/abpServices';
import { useUserStore } from '@/stores/useUserStore';

export const UsersPage: React.FC = () => {
  const { users, loading, fetchUsers, deleteUser, toggleUserActive } = useUserStore();
  const canActivate = isGranted(PermissionNames.Pages_Users_Activation);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);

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
              onClick={() => {
                setEditingId(record.id);
                setModalOpen(true);
              }}
            />
          </Tooltip>
          <Tooltip title={L('ResetPassword') || 'Reset Password'}>
            <Button
              type="text"
              size="small"
              icon={<KeyOutlined />}
              onClick={() => setResetTarget(record)}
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
          <Button
            type="primary"
            icon={<PlusOutlined />}
            className="!bg-indigo-600"
            onClick={() => {
              setEditingId(null);
              setModalOpen(true);
            }}
          >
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

      <UserFormModal
        open={modalOpen}
        editingId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
      />

      <ResetPasswordModal target={resetTarget} onClose={() => setResetTarget(null)} />
    </Card>
  );
};

export default UsersPage;
