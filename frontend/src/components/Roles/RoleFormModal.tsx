import React, { useEffect, useState } from 'react';
import { Checkbox, Form, Input, Modal, Tabs, message } from 'antd';
import { L } from '@/lib/abpUtility';
import { type PermissionDto, roleService } from '@/services/abpServices';

interface RoleFormModalProps {
  open: boolean;
  editingId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export const RoleFormModal: React.FC<RoleFormModalProps> = ({ open, editingId, onClose, onSaved }) => {
  const [allPermissions, setAllPermissions] = useState<PermissionDto[]>([]);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      const perms = await roleService.getAllPermissions();
      if (!active) return;
      setAllPermissions(perms);
      if (editingId) {
        const data = await roleService.getRoleForEdit({ id: editingId });
        if (active) {
          form.setFieldsValue({
            name: data.role.name,
            displayName: data.role.displayName,
            description: data.role.description,
            grantedPermissions: data.grantedPermissionNames || [],
          });
        }
      } else {
        form.resetFields();
        form.setFieldsValue({ grantedPermissions: [] });
      }
    })();
    return () => {
      active = false;
    };
  }, [open, editingId, form]);

  const handleOk = async () => {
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
        await roleService.update(payload);
        message.success('Role updated');
      } else {
        await roleService.create(payload);
        message.success('Role created');
      }
      onClose();
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editingId ? L('EditRole') || 'Edit Role' : L('CreateNewRole') || 'Create Role'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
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
  );
};

export default RoleFormModal;
