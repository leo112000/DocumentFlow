import React, { useEffect } from 'react';
import { Form, Input, Modal, Switch } from 'antd';
import type { DocumentTemplateDto } from '@/services/documentTemplateService';

interface TemplateFormModalProps {
  open: boolean;
  editingTemplate: DocumentTemplateDto | null;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (values: { code?: string; name: string; description?: string; isActive?: boolean }) => void;
}

export const TemplateFormModal: React.FC<TemplateFormModalProps> = ({
  open,
  editingTemplate,
  saving,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open) {
      if (editingTemplate) {
        form.setFieldsValue({
          code: editingTemplate.code,
          name: editingTemplate.name,
          description: editingTemplate.description,
          isActive: editingTemplate.isActive,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true });
      }
    }
  }, [open, editingTemplate, form]);

  return (
    <Modal
      open={open}
      title={editingTemplate ? 'Chỉnh sửa loại hồ sơ' : 'Tạo mới loại hồ sơ'}
      okText="Lưu"
      cancelText="Hủy"
      confirmLoading={saving}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={onSubmit} className="mt-4">
        <Form.Item
          name="code"
          label="Mã loại hồ sơ"
          rules={[{ required: true, message: 'Vui lòng nhập mã loại hồ sơ' }]}
        >
          <Input
            placeholder="Ví dụ: MUASAM, NGHIPHEP"
            disabled={!!editingTemplate}
            maxLength={50}
            className="uppercase"
          />
        </Form.Item>

        <Form.Item
          name="name"
          label="Tên loại hồ sơ"
          rules={[{ required: true, message: 'Vui lòng nhập tên loại hồ sơ' }]}
        >
          <Input placeholder="Ví dụ: Đề nghị mua sắm thiết bị" maxLength={256} />
        </Form.Item>

        <Form.Item name="description" label="Mô tả">
          <Input.TextArea rows={3} placeholder="Mô tả mục đích biểu mẫu..." maxLength={1000} />
        </Form.Item>

        {editingTemplate && (
          <Form.Item name="isActive" label="Trạng thái kích hoạt" valuePropName="checked">
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngừng" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

export default TemplateFormModal;
