import React, { useEffect, useState } from 'react';
import { DatePicker, Form, Input, Modal, Select } from 'antd';
import { L } from '@/lib/abpUtility';
import { userService } from '@/services/abpServices';

interface DelegationFormModalProps {
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (values: {
    toUserId: number;
    startDate: string;
    endDate: string;
    reason?: string;
  }) => void;
}

export const DelegationFormModal: React.FC<DelegationFormModalProps> = ({
  open,
  saving,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();
  const [users, setUsers] = useState<{ id: number; userName: string; fullName: string }[]>([]);

  useEffect(() => {
    if (open) {
      form.resetFields();
      userService.getAll({ skipCount: 0, maxResultCount: 100 }).then((res) => setUsers(res.items));
    }
  }, [open, form]);

  const handleFinish = (values: {
    toUserId: number;
    dateRange: [{ toISOString: () => string }, { toISOString: () => string }];
    reason?: string;
  }) => {
    onSubmit({
      toUserId: values.toUserId,
      startDate: values.dateRange[0].toISOString(),
      endDate: values.dateRange[1].toISOString(),
      reason: values.reason,
    });
  };

  return (
    <Modal
      open={open}
      title={L('CreateDelegation')}
      okText={L('Confirm')}
      cancelText={L('Cancel')}
      confirmLoading={saving}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Form.Item
          name="toUserId"
          label={L('ToUser')}
          rules={[{ required: true }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            options={users.map((u) => ({
              label: `${u.fullName || u.userName} (${u.userName})`,
              value: u.id,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="dateRange"
          label={L('DateRange')}
          rules={[{ required: true }]}
        >
          <DatePicker.RangePicker showTime className="w-full" format="DD/MM/YYYY HH:mm" />
        </Form.Item>

        <Form.Item name="reason" label={L('Reason')}>
          <Input.TextArea rows={3} maxLength={500} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default DelegationFormModal;
