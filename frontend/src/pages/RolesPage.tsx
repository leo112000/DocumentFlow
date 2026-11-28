import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import RoleFormModal from '@/components/Roles/RoleFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { L } from '@/lib/abpUtility';
import { type RoleDto, roleService } from '@/services/abpServices';
import type { PagedResultDto } from '@/services/dto/common';

export const RolesPage: React.FC = () => {
  const [roles, setRoles] = useState<PagedResultDto<RoleDto>>({ totalCount: 0, items: [] });
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await roleService.getAll({
        skipCount: (page - 1) * pageSize,
        maxResultCount: pageSize,
        keyword: debouncedKeyword || undefined,
      });
      setRoles(res);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteRole = async (id: number) => {
    try {
      await roleService.delete({ id });
      message.success('Role deleted');
      loadData();
    } catch {
      message.error('Failed to delete role');
    }
  };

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
      render: (text) => <span className="text-slate-500">{text || '-'}</span>,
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
            onConfirm={() => handleDeleteRole(record.id)}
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
            {L('CreateNewRole') || 'Create Role'}
          </Button>
        </div>
      </div>

      <ResponsiveTableCardList<RoleDto>
        loading={loading}
        dataSource={roles.items}
        columns={columns}
        rowKey="id"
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
            statusNode={
              <StatusPill tone="inProgress">
                {record.displayName}
              </StatusPill>
            }
            title={record.displayName}
            subTitle={record.description}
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
                  onConfirm={() => handleDeleteRole(record.id)}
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
