import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, message } from 'antd';
import type { OrganizationUnitDto } from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

interface UnitFormModalProps {
  open: boolean;
  editingUnit: OrganizationUnitDto | null;
  parentId: number | null;
  onClose: () => void;
}

export const UnitFormModal: React.FC<UnitFormModalProps> = ({ open, editingUnit, parentId, onClose }) => {
  const { createUnit, updateUnit } = useOrganizationUnitStore();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    if (editingUnit) {
      form.setFieldsValue({ displayName: editingUnit.displayName });
    } else {
      form.resetFields();
    }
  }, [open, editingUnit, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingUnit) {
        await updateUnit({ id: editingUnit.id, displayName: values.displayName });
        message.success('Department updated');
      } else {
        await createUnit({ parentId, displayName: values.displayName });
        message.success('Department created');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        editingUnit
          ? `Edit "${editingUnit.displayName}"`
          : parentId
            ? 'Add Child Department'
            : 'Add Root Department'
      }
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={saving}
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="displayName"
          label="Department Name"
          rules={[{ required: true, message: 'Please enter a department name' }]}
        >
          <Input placeholder="e.g. Finance Department" autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default UnitFormModal;
