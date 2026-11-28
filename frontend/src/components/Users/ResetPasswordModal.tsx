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
      message.success(L('PasswordResetSuccessfully') || 'Đặt lại mật khẩu thành công');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`${L('ResetPassword') || 'Đặt lại mật khẩu'} — ${target?.userName || ''}`}
      open={Boolean(target)}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnClose
      onOk={handleOk}
      okText={L('Save') || 'Lưu'}
      cancelText={L('Cancel') || 'Hủy'}
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="adminPassword"
          label={L('AdminPassword') || 'Mật khẩu quản trị'}
          rules={[{ required: true, message: L('ThisFieldIsRequired') || 'Vui lòng nhập mật khẩu quản trị' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu quản trị" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={L('NewPassword') || 'Mật khẩu mới'}
          rules={[{ required: true, message: L('ThisFieldIsRequired') || 'Vui lòng nhập mật khẩu mới' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu mới cho tài khoản" />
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

export default ResetPasswordModal;
