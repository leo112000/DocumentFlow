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
      message.success(L('PasswordChangedSuccessfully') || 'Đổi mật khẩu thành công');
      form.resetFields();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={L('ChangePassword') || L('UpdatePassword') || 'Đổi mật khẩu'}
      open={open}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnClose
      onOk={handleOk}
      okText={L('Save') || 'Lưu'}
      cancelText={L('Cancel') || 'Hủy'}
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="currentPassword"
          label={L('CurrentPassword') || 'Mật khẩu hiện tại'}
          rules={[{ required: true, message: L('ThisFieldIsRequired') || 'Vui lòng nhập mật khẩu hiện tại' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu hiện tại" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={L('NewPassword') || 'Mật khẩu mới'}
          rules={[{ required: true, message: L('ThisFieldIsRequired') || 'Vui lòng nhập mật khẩu mới' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu mới" />
        </Form.Item>
        <Form.Item
          name="confirmNewPassword"
          label={L('ConfirmNewPassword') || 'Xác nhận mật khẩu mới'}
          dependencies={['newPassword']}
          rules={[
            { required: true, message: L('ThisFieldIsRequired') || 'Vui lòng xác nhận mật khẩu mới' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error(L('PasswordsDoNotMatch') || 'Mật khẩu xác nhận không khớp'));
              },
            }),
          ]}
        >
          <Input.Password placeholder="Nhập lại mật khẩu mới" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ChangePasswordModal;
