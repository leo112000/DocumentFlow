import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { L, Lf } from '@/lib/abpUtility';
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
        message.success(L('DepartmentUpdated'));
      } else {
        await createUnit({ parentId, displayName: values.displayName });
        message.success(L('DepartmentCreated'));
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
          ? Lf('EditUnitTitle', editingUnit.displayName)
          : parentId
            ? L('AddChildDepartment')
            : L('AddRootDepartment')
      }
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={L('Save')}
      cancelText={L('Cancel')}
      confirmLoading={saving}
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="mt-2">
        <Form.Item
          name="displayName"
          label={L('DepartmentName')}
          rules={[{ required: true, message: L('DepartmentNameRequired') }]}
        >
          <Input placeholder={L('DepartmentNamePlaceholder')} autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default UnitFormModal;
