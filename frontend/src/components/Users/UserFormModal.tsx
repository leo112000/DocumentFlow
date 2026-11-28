import React, { useEffect, useState } from 'react';
import { Checkbox, Form, Input, Modal, Tabs, message } from 'antd';
import { L } from '@/lib/abpUtility';
import { type RoleOptionDto, userService } from '@/services/abpServices';

interface UserFormModalProps {
  open: boolean;
  editingId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({ open, editingId, onClose, onSaved }) => {
  const [roles, setRoles] = useState<RoleOptionDto[]>([]);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      const roleList = await userService.getRoles();
      if (!active) return;
      setRoles(roleList);
      if (editingId) {
        const user = await userService.get({ id: editingId });
        if (active) {
          form.setFieldsValue({ ...user, roleNames: user.roleNames || [] });
        }
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true, roleNames: [] });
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
        userName: values.userName,
        name: values.name,
        surname: values.surname,
        emailAddress: values.emailAddress,
        isActive: Boolean(values.isActive),
        roleNames: values.roleNames || [],
        ...(editingId ? { id: editingId } : { password: values.password }),
      };
      if (editingId) {
        await userService.update(payload);
        message.success('User updated');
      } else {
        await userService.create(payload);
        message.success('User created');
      }
      onClose();
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editingId ? L('EditUser') || 'Edit User' : L('CreateNewUser') || 'Create User'}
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
              label: L('UserDetails') || 'User Details',
              children: (
                <>
                  <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    <Form.Item
                      name="name"
                      label={L('Name') || 'First Name'}
                      rules={[{ required: true, message: 'Required' }]}
                    >
                      <Input />
                    </Form.Item>
                    <Form.Item
                      name="surname"
                      label={L('Surname') || 'Last Name'}
                      rules={[{ required: true, message: 'Required' }]}
                    >
                      <Input />
                    </Form.Item>
                  </div>
                  <Form.Item
                    name="userName"
                    label={L('UserName') || 'Username'}
                    rules={[{ required: true, message: 'Required' }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item
                    name="emailAddress"
                    label={L('EmailAddress') || 'Email'}
                    rules={[
                      { required: true, message: 'Required' },
                      { type: 'email', message: 'Invalid email' },
                    ]}
                  >
                    <Input />
                  </Form.Item>
                  {!editingId && (
                    <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                      <Form.Item
                        name="password"
                        label={L('Password') || 'Password'}
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <Input.Password />
                      </Form.Item>
                      <Form.Item
                        name="confirmPassword"
                        label={L('ConfirmPassword') || 'Confirm Password'}
                        dependencies={['password']}
                        rules={[
                          { required: true, message: 'Required' },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              if (!value || getFieldValue('password') === value) {
                                return Promise.resolve();
                              }
                              return Promise.reject(new Error('Passwords do not match'));
                            },
                          }),
                        ]}
                      >
                        <Input.Password />
                      </Form.Item>
                    </div>
                  )}
                  <Form.Item name="isActive" valuePropName="checked">
                    <Checkbox>{L('IsActive') || 'Active'}</Checkbox>
                  </Form.Item>
                </>
              ),
            },
            {
              key: 'roles',
              label: L('Roles') || 'Roles',
              forceRender: true,
              children: (
                <Form.Item name="roleNames">
                  <Checkbox.Group className="grid grid-cols-2 gap-2">
                    {roles.map((r) => (
                      <Checkbox key={r.normalizedName} value={r.normalizedName}>
                        {r.displayName}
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

export default UserFormModal;
