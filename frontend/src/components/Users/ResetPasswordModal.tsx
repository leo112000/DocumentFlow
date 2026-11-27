import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { L } from '@/lib/abpUtility';
import { type UserDto, userService } from '@/services/abpServices';

interface ResetPasswordModalProps {
  target: UserDto | null;
  onClose: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({ target, onClose }) => {
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (target) {
      form.resetFields();
    }
  }, [target, form]);

  const handleOk = async () => {
    if (!target) return;
    const values = await form.validateFields();
    setSaving(true);
    try {
      await userService.resetPassword({
        adminPassword: values.adminPassword,
        userId: target.id,
        newPassword: values.newPassword,
      });
      message.success(L('SavedSuccessfully') || 'Password reset successfully');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`${L('ResetPassword') || 'Reset Password'} — ${target?.userName || ''}`}
      open={Boolean(target)}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnClose
      onOk={handleOk}
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="adminPassword"
          label={L('AdminPassword') || 'Your Admin Password'}
          rules={[{ required: true, message: 'Required' }]}
        >
          <Input.Password />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={L('NewPassword') || 'New Password'}
          rules={[{ required: true, message: 'Required' }]}
        >
          <Input.Password />
        </Form.Item>
        <Form.Item
          name="confirmNewPassword"
          label={L('ConfirmNewPassword') || 'Confirm New Password'}
          dependencies={['newPassword']}
          rules={[
            { required: true, message: 'Required' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error(L('PasswordsDoNotMatch') || 'Passwords do not match'));
              },
            }),
          ]}
        >
          <Input.Password />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ResetPasswordModal;
