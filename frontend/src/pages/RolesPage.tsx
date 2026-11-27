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
  Tabs,
  Typography,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { L } from '@/lib/abpUtility';
import type { RoleDto } from '@/services/abpServices';
import { useRoleStore } from '@/stores/useRoleStore';

export const RolesPage: React.FC = () => {
  const {
    roles,
    allPermissions,
    loading,
    fetchRoles,
    fetchAllPermissions,
    getRoleForEdit,
    createRole,
    updateRole,
    deleteRole,
  } = useRoleStore();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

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

  const openCreateModal = async () => {
    setEditingId(null);
    await fetchAllPermissions();
    form.resetFields();
    form.setFieldsValue({ grantedPermissions: [] });
    setModalOpen(true);
  };

  const openEditModal = async (id: number) => {
    setEditingId(id);
    await fetchAllPermissions();
    const data = await getRoleForEdit(id);
    form.setFieldsValue({
      name: data.role.name,
      displayName: data.role.displayName,
      description: data.role.description,
      grantedPermissions: data.grantedPermissionNames || [],
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = {
        name: values.name,
        displayName: values.displayName,
        description: values.description || '',
        grantedPermissions: values.grantedPermissions || [],
        ...(editingId ? { id: editingId } : {}),
      };
      if (editingId) {
        await updateRole(payload);
        message.success('Role updated');
      } else {
        await createRole(payload);
        message.success('Role created');
      }
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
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
            onClick={() => openEditModal(record.id)}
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
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} className="!bg-indigo-600">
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

      <Modal
        title={editingId ? L('EditRole') || 'Edit Role' : L('CreateNewRole') || 'Create Role'}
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
                label: L('RoleDetails') || 'Role Details',
                children: (
                  <>
                    <Form.Item
                      name="name"
                      label={L('RoleName') || 'Role Name'}
                      rules={[{ required: true, message: 'Required' }]}
                    >
                      <Input />
                    </Form.Item>
                    <Form.Item
                      name="displayName"
                      label={L('DisplayName') || 'Display Name'}
                      rules={[{ required: true, message: 'Required' }]}
                    >
                      <Input />
                    </Form.Item>
                    <Form.Item name="description" label={L('Description') || 'Description'}>
                      <Input.TextArea rows={3} />
                    </Form.Item>
                  </>
                ),
              },
              {
                key: 'permissions',
                label: L('Permissions') || 'Permissions',
                forceRender: true,
                children: (
                  <Form.Item name="grantedPermissions">
                    <Checkbox.Group className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {allPermissions.map((p) => (
                        <Checkbox key={p.name} value={p.name}>
                          {p.displayName || p.name}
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
    </Card>
  );
};

export default RolesPage;
