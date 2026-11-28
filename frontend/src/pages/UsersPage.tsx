import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Switch, Tag, Tooltip, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import ResetPasswordModal from '@/components/Users/ResetPasswordModal';
import UserFormModal from '@/components/Users/UserFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { type UserDto, userService } from '@/services/abpServices';
import type { PagedResultDto } from '@/services/dto/common';

export const UsersPage: React.FC = () => {
  const canActivate = isGranted(PermissionNames.Pages_Users_Activation);
  const [users, setUsers] = useState<PagedResultDto<UserDto>>({ totalCount: 0, items: [] });
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resetTarget, setResetTarget] = useState<UserDto | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.getAll({
        skipCount: (page - 1) * pageSize,
        maxResultCount: pageSize,
        keyword: debouncedKeyword || undefined,
      });
      setUsers(res);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleActive = async (user: UserDto, checked: boolean) => {
    try {
      if (checked) {
        await userService.activate(user.id);
      } else {
        await userService.deActivate(user.id);
      }
      message.success(checked ? 'User activated' : 'User deactivated');
      loadData();
    } catch {
      message.error('Failed to change user activation');
    }
  };

  const handleDeleteUser = async (id: number) => {
    try {
      await userService.delete({ id });
      message.success('User deleted');
      loadData();
    } catch {
      message.error('Failed to delete user');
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
    },
    {
      title: L('IsActive') || 'Active',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (active: boolean, record) => (
        <Switch
          checked={active}
          disabled={!canActivate}
          onChange={(checked) => handleToggleActive(record, checked)}
        />
      ),
    },
    {
      title: L('Roles') || 'Roles',
      dataIndex: 'roleNames',
      key: 'roleNames',
      render: (roles: string[]) => (
        <Space size={[0, 4]} wrap>
          {(roles || []).map((r) => (
            <Tag key={r} color="blue" className="rounded-full">
              {r}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: L('Actions') || 'Actions',
      key: 'actions',
      width: 140,
      align: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title={L('ResetPassword') || 'Reset Password'}>
            <Button
              type="text"
              size="small"
              icon={<KeyOutlined />}
              onClick={() => setResetTarget(record)}
            />
          </Tooltip>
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
          <Popconfirm
            title="Delete this user?"
            onConfirm={() => handleDeleteUser(record.id)}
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
            placeholder={L('SearchWithThreeDot') || 'Search...'}
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-64"
            allowClear
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingId(null);
              setModalOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            {L('CreateNewUser') || 'Create User'}
          </Button>
        </div>
      </div>

      <ResponsiveTableCardList<UserDto>
        loading={loading}
        dataSource={users.items}
        columns={columns}
        rowKey="id"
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
                  icon={<KeyOutlined />}
                  onClick={() => setResetTarget(record)}
                  className="min-h-[34px]"
                >
                  Reset
                </Button>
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
                <Popconfirm
                  title="Delete this user?"
                  onConfirm={() => handleDeleteUser(record.id)}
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

      <ResetPasswordModal
        target={resetTarget}
        onClose={() => setResetTarget(null)}
      />
    </Card>
  );
};

export default UsersPage;
