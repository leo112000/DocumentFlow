import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, Switch } from 'antd';
import { L } from '@/lib/abpUtility';
import { removeVietnameseTones } from './FieldConfigModal';
import type { DocumentTemplateDto } from '@/services/documentTemplateService';

const slugifyToCode = (name: string): string => {
  if (!name) return '';
  const clean = removeVietnameseTones(name)
    .replace(/[^a-zA-Z0-9\s_]/g, ' ')
    .trim();
  const words = clean.split(/[\s_]+/).filter(Boolean);
  return words.map((w) => w.toUpperCase()).join('_');
};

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
  const [isCodeTouched, setIsCodeTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setIsCodeTouched(false);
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

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!editingTemplate && !isCodeTouched) {
      form.setFieldsValue({ code: slugifyToCode(val) });
    }
  };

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
          name="name"
          label={L('TemplateName')}
          rules={[{ required: true }]}
        >
          <Input maxLength={256} onChange={handleNameChange} placeholder="vd: Đề xuất mua sắm, Đơn xin nghỉ phép..." />
        </Form.Item>

        <Form.Item
          name="code"
          label={L('TemplateCode')}
          rules={[{ required: true }]}
          extra={!editingTemplate ? 'Tự động tạo mã in hoa từ Tên loại hồ sơ (có thể tự chỉnh sửa)' : undefined}
        >
          <Input
            placeholder="MUASAM, NGHIPHEP..."
            disabled={!!editingTemplate}
            maxLength={50}
            className="uppercase"
            onChange={(e) => {
              if (e.target.value) {
                setIsCodeTouched(true);
              } else {
                setIsCodeTouched(false);
              }
            }}
          />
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
