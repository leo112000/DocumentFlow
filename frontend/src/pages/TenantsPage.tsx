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
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { L } from '@/lib/abpUtility';
import type { TenantDto } from '@/services/abpServices';
import { useTenantStore } from '@/stores/useTenantStore';

export const TenantsPage: React.FC = () => {
  const { tenants, loading, fetchTenants, getTenant, createTenant, updateTenant, deleteTenant } =
    useTenantStore();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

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

  const openCreateModal = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalOpen(true);
  };

  const openEditModal = async (id: number) => {
    setEditingId(id);
    const tenant = await getTenant(id);
    form.setFieldsValue(tenant);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) {
        await updateTenant({
          id: editingId,
          tenancyName: values.tenancyName,
          name: values.name,
          isActive: Boolean(values.isActive),
        });
        message.success('Tenant updated');
      } else {
        await createTenant({
          tenancyName: values.tenancyName,
          name: values.name,
          adminEmailAddress: values.adminEmailAddress,
          connectionString: values.connectionString || undefined,
          isActive: Boolean(values.isActive),
        });
        message.success('Tenant created');
      }
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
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
            onClick={() => openEditModal(record.id)}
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
          <Typography.Text className="text-xs text-slate-500">
            Manage multi-tenant organizations and isolation
          </Typography.Text>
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
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} className="!bg-indigo-600">
            {L('CreateNewTenant') || 'New Tenant'}
          </Button>
        </div>
      </div>

      <Table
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
      />

      <Modal
        title={editingId ? L('EditTenant') || 'Edit Tenant' : L('CreateNewTenant') || 'Create Tenant'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        destroyOnClose
        width={500}
      >
        <Form form={form} layout="vertical" className="mt-2">
          <Form.Item
            name="tenancyName"
            label={L('TenancyName') || 'Tenancy Name'}
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="name"
            label={L('Name') || 'Name'}
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input />
          </Form.Item>
          {!editingId && (
            <>
              <Form.Item
                name="adminEmailAddress"
                label={L('AdminEmailAddress') || 'Admin Email'}
                rules={[
                  { required: true, message: 'Required' },
                  { type: 'email', message: 'Invalid email' },
                ]}
              >
                <Input />
              </Form.Item>
              <Form.Item
                name="connectionString"
                label={L('DatabaseConnectionString') || 'Connection String (Optional)'}
              >
                <Input placeholder="Leave blank for host database" />
              </Form.Item>
            </>
          )}
          <Form.Item name="isActive" valuePropName="checked">
            <Checkbox>{L('IsActive') || 'Active'}</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default TenantsPage;
