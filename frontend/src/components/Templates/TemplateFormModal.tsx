import React, { useEffect } from 'react';
import { Form, Input, Modal, Switch } from 'antd';
import { L } from '@/lib/abpUtility';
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
      title={editingTemplate ? L('EditTemplate') : L('CreateTemplate')}
      okText={L('Save')}
      cancelText={L('Cancel')}
      confirmLoading={saving}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={onSubmit} className="mt-4">
        <Form.Item
          name="code"
          label={L('TemplateCode')}
          rules={[{ required: true }]}
        >
          <Input
            placeholder="MUASAM, NGHIPHEP..."
            disabled={!!editingTemplate}
            maxLength={50}
            className="uppercase"
          />
        </Form.Item>

        <Form.Item
          name="name"
          label={L('TemplateName')}
          rules={[{ required: true }]}
        >
          <Input maxLength={256} />
        </Form.Item>

        <Form.Item name="description" label={L('Description')}>
          <Input.TextArea rows={3} maxLength={1000} />
        </Form.Item>

        {editingTemplate && (
          <Form.Item name="isActive" label={L('Status')} valuePropName="checked">
            <Switch checkedChildren={L('Active')} unCheckedChildren={L('Inactive')} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

export default TemplateFormModal;
