import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import RoleFormModal from '@/components/Roles/RoleFormModal';
import { L } from '@/lib/abpUtility';
import type { RoleDto } from '@/services/abpServices';
import { useRoleStore } from '@/stores/useRoleStore';
import { useDebounce } from '@/hooks/useDebounce';

export const RolesPage: React.FC = () => {
  const { roles, loading, fetchRoles, deleteRole } = useRoleStore();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = useCallback(() => {
    fetchRoles({
      skipCount: (page - 1) * pageSize,
      maxResultCount: pageSize,
      keyword: debouncedKeyword || undefined,
    });
  }, [fetchRoles, debouncedKeyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns: ColumnsType<RoleDto> = [
    {
      title: L('RoleName') || 'Role Name',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <span className="font-medium text-slate-800">{text}</span>,
    },
    {
      title: L('DisplayName') || 'Display Name',
      dataIndex: 'displayName',
      key: 'displayName',
    },
    {
      title: L('Description') || 'Description',
      dataIndex: 'description',
      key: 'description',
      className: 'text-slate-500',
    },
    {
      title: L('Actions') || 'Actions',
      key: 'actions',
      width: 120,
      align: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingId(record.id);
              setModalOpen(true);
            }}
          />
          <Popconfirm
            title="Delete this role?"
            onConfirm={async () => {
              await deleteRole(record.id);
              message.success('Role deleted');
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
            {L('Roles') || 'Roles'}
          </Typography.Title>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input.Search
            allowClear
            placeholder={L('SearchWithThreeDot') || 'Search roles...'}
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

      <ResponsiveTableCardList<RoleDto>
        rowKey="id"
        columns={columns}
        dataSource={roles.items}
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total: roles.totalCount,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        renderMobileCard={(record) => (
          <MobileTouchCard
            code={record.name}
            statusNode={<StatusPill tone="inProgress">Role</StatusPill>}
            title={record.displayName || record.name}
            subTitle={record.description || 'Vai trò hệ thống'}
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
                <Popconfirm
                  title="Delete this role?"
                  onConfirm={async () => {
                    await deleteRole(record.id);
                    message.success('Role deleted');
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

      <RoleFormModal
        open={modalOpen}
        editingId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
      />
    </Card>
  );
};

export default RolesPage;
