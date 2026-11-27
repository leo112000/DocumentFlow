import React, { useEffect, useState } from 'react';
import { Checkbox, Form, Input, Modal, message } from 'antd';
import { L } from '@/lib/abpUtility';
import { useTenantStore } from '@/stores/useTenantStore';

interface TenantFormModalProps {
  open: boolean;
  editingId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export const TenantFormModal: React.FC<TenantFormModalProps> = ({ open, editingId, onClose, onSaved }) => {
  const { getTenant, createTenant, updateTenant } = useTenantStore();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      if (editingId) {
        const tenant = await getTenant(editingId);
        if (active) form.setFieldsValue(tenant);
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [open, editingId, form, getTenant]);

  const handleOk = async () => {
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
      onClose();
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editingId ? L('EditTenant') || 'Edit Tenant' : L('CreateNewTenant') || 'Create Tenant'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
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
  );
};

export default TenantFormModal;
