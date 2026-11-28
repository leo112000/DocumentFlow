import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Tag, Typography, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import TenantFormModal from '@/components/Tenants/TenantFormModal';
import { useDebounce } from '@/hooks/useDebounce';
import { L } from '@/lib/abpUtility';
import { type TenantDto, tenantService } from '@/services/abpServices';
import type { PagedResultDto } from '@/services/dto/common';

export const TenantsPage: React.FC = () => {
  const [tenants, setTenants] = useState<PagedResultDto<TenantDto>>({ totalCount: 0, items: [] });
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
      const res = await tenantService.getAll({
        skipCount: (page - 1) * pageSize,
        maxResultCount: pageSize,
        keyword: debouncedKeyword || undefined,
      });
      setTenants(res);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteTenant = async (id: number) => {
    try {
      await tenantService.delete({ id });
      message.success('Tenant deleted');
      loadData();
    } catch {
      message.error('Failed to delete tenant');
    }
  };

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
            onConfirm={() => handleDeleteTenant(record.id)}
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
            {L('CreateNewTenant') || 'Create Tenant'}
          </Button>
        </div>
      </div>

      <ResponsiveTableCardList<TenantDto>
        loading={loading}
        dataSource={tenants.items}
        columns={columns}
        rowKey="id"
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
            subTitle={record.name}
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
                  onConfirm={() => handleDeleteTenant(record.id)}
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
