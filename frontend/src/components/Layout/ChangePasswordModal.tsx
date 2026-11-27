import React, { useState } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { L } from '@/lib/abpUtility';
import { userService } from '@/services/abpServices';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ open, onClose }) => {
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const handleOk = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      await userService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success(L('SavedSuccessfully') || 'Password changed successfully');
      form.resetFields();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={L('UpdatePassword') || 'Change Password'}
      open={open}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnClose
      onOk={handleOk}
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="currentPassword"
          label={L('CurrentPassword') || 'Current Password'}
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

export default ChangePasswordModal;
