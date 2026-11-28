import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Switch, Tag, Tooltip, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import ResetPasswordModal from '@/components/Users/ResetPasswordModal';
import UserFormModal from '@/components/Users/UserFormModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import type { UserDto } from '@/services/abpServices';
import { useUserStore } from '@/stores/useUserStore';
import { useDebounce } from '@/hooks/useDebounce';

export const UsersPage: React.FC = () => {
  const { users, loading, fetchUsers, deleteUser, toggleUserActive } = useUserStore();
  const canActivate = isGranted(PermissionNames.Pages_Users_Activation);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);

  const loadData = useCallback(() => {
    fetchUsers({
      skipCount: (page - 1) * pageSize,
      maxResultCount: pageSize,
      keyword: debouncedKeyword || undefined,
    });
  }, [fetchUsers, debouncedKeyword, page, pageSize]);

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
            {L('Create')}
          </Button>
        </div>
      </div>

      <ResponsiveTableCardList<UserDto>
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
        renderMobileCard={(record) => (
          <MobileTouchCard
            code={record.userName}
            statusNode={
              <StatusPill tone={record.isActive ? 'approved' : 'rejected'}>
                {record.isActive ? (L('Yes') || 'Active') : (L('No') || 'Inactive')}
              </StatusPill>
            }
            title={`${record.name || ''} ${record.surname || ''}`.trim() || record.userName}
            subTitle={record.emailAddress}
            actionNode={
              <div className="flex items-center gap-2">
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => {
                    setEditingId(record.id);
                    setModalOpen(true);
                  }}
                  className="min-h-[34px]"
                >
                  {L('Edit') || 'Edit'}
                </Button>
                <Button
                  size="small"
                  icon={<KeyOutlined />}
                  onClick={() => setResetTarget(record)}
                  className="min-h-[34px]"
                >
                  {L('ResetPassword') || 'Reset'}
                </Button>
                <Popconfirm
                  title="Delete this user?"
                  onConfirm={async () => {
                    await deleteUser(record.id);
                    message.success('User deleted');
                  }}
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} className="min-h-[34px]">
                    {L('Delete') || 'Delete'}
                  </Button>
                </Popconfirm>
              </div>
            }
          />
        )}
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
