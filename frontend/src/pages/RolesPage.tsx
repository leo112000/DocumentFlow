import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Table, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import RoleFormModal from '@/components/Roles/RoleFormModal';
import { L } from '@/lib/abpUtility';
import type { RoleDto } from '@/services/abpServices';
import { useRoleStore } from '@/stores/useRoleStore';

export const RolesPage: React.FC = () => {
  const { roles, loading, fetchRoles, deleteRole } = useRoleStore();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = useCallback(() => {
    fetchRoles({
      skipCount: (page - 1) * pageSize,
      maxResultCount: pageSize,
      keyword: keyword || undefined,
    });
  }, [fetchRoles, keyword, page, pageSize]);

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
          <Typography.Text className="text-xs text-slate-500">
            Configure roles and granular permission assignments
          </Typography.Text>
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
            {L('CreateNewRole') || 'New Role'}
          </Button>
        </div>
      </div>

      <Table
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
