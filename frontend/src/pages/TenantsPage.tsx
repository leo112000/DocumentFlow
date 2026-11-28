import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Tag, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import TenantFormModal from '@/components/Tenants/TenantFormModal';
import { L } from '@/lib/abpUtility';
import type { TenantDto } from '@/services/abpServices';
import { useTenantStore } from '@/stores/useTenantStore';

export const TenantsPage: React.FC = () => {
  const { tenants, loading, fetchTenants, deleteTenant } = useTenantStore();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = useCallback(() => {
    fetchTenants({
      skipCount: (page - 1) * pageSize,
      maxResultCount: pageSize,
      keyword: keyword || undefined,
    });
  }, [fetchTenants, keyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns: ColumnsType<TenantDto> = [
    {
      title: L('TenancyName') || 'Tenancy Name',
      dataIndex: 'tenancyName',
      key: 'tenancyName',
      render: (text) => <span className="font-medium text-slate-800">{text}</span>,
    },
    {
      title: L('Name') || 'Display Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: L('IsActive') || 'Status',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 110,
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'red'} className="rounded-full">
          {active ? L('Yes') || 'Active' : L('No') || 'Inactive'}
        </Tag>
      ),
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
            title="Delete this tenant?"
            onConfirm={async () => {
              await deleteTenant(record.id);
              message.success('Tenant deleted');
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
            {L('Tenants') || 'Tenants'}
          </Typography.Title>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input.Search
            allowClear
            placeholder={L('SearchWithThreeDot') || 'Search tenants...'}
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

      <ResponsiveTableCardList<TenantDto>
        rowKey="id"
        columns={columns}
        dataSource={tenants.items}
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total: tenants.totalCount,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        renderMobileCard={(record) => (
          <MobileTouchCard
            code={record.tenancyName}
            statusNode={
              <StatusPill tone={record.isActive ? 'approved' : 'rejected'}>
                {record.isActive ? (L('Yes') || 'Active') : (L('No') || 'Inactive')}
              </StatusPill>
            }
            title={record.name}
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
                  title="Delete this tenant?"
                  onConfirm={async () => {
                    await deleteTenant(record.id);
                    message.success('Tenant deleted');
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

      <TenantFormModal
        open={modalOpen}
        editingId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
      />
    </Card>
  );
};

export default TenantsPage;
