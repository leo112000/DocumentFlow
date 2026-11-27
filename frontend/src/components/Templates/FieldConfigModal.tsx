import React, { useEffect } from 'react';
import { Button, Col, Form, Input, InputNumber, Modal, Row, Select, Switch } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  ConditionOperator,
  ConditionOperatorOptions,
  FormFieldType,
  FormFieldTypeOptions,
  TableColumnTypeOptions,
} from '@/lib/enum';
import type { FormFieldDefinition } from '@/services/documentTemplateService';

interface FieldConfigModalProps {
  open: boolean;
  editingField: FormFieldDefinition | null;
  existingFields: FormFieldDefinition[];
  onCancel: () => void;
  onSave: (field: FormFieldDefinition) => void;
}

export const FieldConfigModal: React.FC<FieldConfigModalProps> = ({
  open,
  editingField,
  existingFields,
  onCancel,
  onSave,
}) => {
  const [form] = Form.useForm();
  const fieldType = Form.useWatch('type', form);

  useEffect(() => {
    if (open) {
      if (editingField) {
        form.setFieldsValue(editingField);
      } else {
        form.resetFields();
        form.setFieldsValue({ type: FormFieldType.Text, required: false, indexed: false });
      }
    }
  }, [open, editingField, form]);

  const otherFields = existingFields
    .filter((f) => f.key !== editingField?.key)
    .map((f) => ({ label: `${f.label} (${f.key})`, value: f.key }));

  const handleFinish = (values: FormFieldDefinition) => {
    const cleaned: FormFieldDefinition = { ...values, key: values.key.trim() };
    if (!cleaned.visibleCondition?.field) {
      delete cleaned.visibleCondition;
    }
    onSave(cleaned);
  };

  return (
    <Modal
      open={open}
      title={editingField ? 'Cấu hình trường dữ liệu' : 'Thêm trường dữ liệu mới'}
      width={680}
      okText="Xác nhận"
      cancelText="Hủy"
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="label" label="Tên hiển thị (Label)" rules={[{ required: true, message: 'Bắt buộc' }]}>
              <Input placeholder="Ví dụ: Tổng số tiền" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="key"
              label="Mã trường (Key)"
              rules={[
                { required: true, message: 'Bắt buộc' },
                { pattern: /^[a-zA-Z0-9_]+$/, message: 'Chỉ chứa chữ, số, dấu gạch dưới' },
              ]}
            >
              <Input placeholder="Ví dụ: amount" disabled={!!editingField} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label="Kiểu dữ liệu" rules={[{ required: true }]}>
              <Select options={FormFieldTypeOptions} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="required" label="Bắt buộc nhập" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="indexed" label="Đánh chỉ mục lọc" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>

        {(fieldType === FormFieldType.Text ||
          fieldType === FormFieldType.Number ||
          fieldType === FormFieldType.Dropdown) && (
          <Form.Item name="defaultValue" label="Giá trị mặc định">
            {fieldType === FormFieldType.Number ? (
              <InputNumber className="w-full" placeholder="Nhập số mặc định..." />
            ) : (
              <Input placeholder="Nhập giá trị mặc định..." />
            )}
          </Form.Item>
        )}

        {fieldType === FormFieldType.Text && (
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="maxLength" label="Độ dài tối đa">
                <InputNumber className="w-full" min={1} max={4000} placeholder="Ví dụ: 256" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="pattern" label="Biểu thức Regex">
                <Input placeholder="Ví dụ: ^[A-Z0-9]+$" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="patternMessage" label="Thông báo lỗi Regex">
                <Input placeholder="Sai định dạng..." />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.Number && (
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="min" label="Giá trị nhỏ nhất (Min)">
                <InputNumber className="w-full" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="max" label="Giá trị lớn nhất (Max)">
                <InputNumber className="w-full" />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.File && (
          <Row gutter={16}>
            <Col span={14}>
              <Form.Item name="allowedExtensions" label="Định dạng cho phép">
                <Input placeholder="Ví dụ: .pdf,.docx,.xlsx,.png,.jpg" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="maxSizeMb" label="Dung lượng tối đa (MB)">
                <InputNumber className="w-full" min={1} max={20} placeholder="Tối đa 20 MB" />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.Dropdown && (
          <Form.Item label="Danh sách lựa chọn (Options)">
            <Form.List name="options">
              {(fields, { add, remove }) => (
                <div className="space-y-2">
                  {fields.map(({ key, name }) => (
                    <Row key={key} gutter={8} align="middle">
                      <Col span={10}>
                        <Form.Item name={[name, 'label']} rules={[{ required: true, message: 'Nhập nhãn' }]} className="!mb-0">
                          <Input placeholder="Nhãn hiển thị" />
                        </Form.Item>
                      </Col>
                      <Col span={10}>
                        <Form.Item name={[name, 'value']} rules={[{ required: true, message: 'Nhập giá trị' }]} className="!mb-0">
                          <Input placeholder="Giá trị lưu" />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    Thêm lựa chọn
                  </Button>
                </div>
              )}
            </Form.List>
          </Form.Item>
        )}

        {fieldType === FormFieldType.Table && (
          <Form.Item label="Cấu hình các cột của bảng">
            <Form.List name="columns">
              {(fields, { add, remove }) => (
                <div className="space-y-2">
                  {fields.map(({ key, name }) => (
                    <Row key={key} gutter={8} align="middle">
                      <Col span={7}>
                        <Form.Item name={[name, 'label']} rules={[{ required: true, message: 'Nhãn cột' }]} className="!mb-0">
                          <Input placeholder="Tên cột" />
                        </Form.Item>
                      </Col>
                      <Col span={7}>
                        <Form.Item name={[name, 'key']} rules={[{ required: true, message: 'Mã cột' }]} className="!mb-0">
                          <Input placeholder="Mã cột" />
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name={[name, 'type']} initialValue={FormFieldType.Text} className="!mb-0">
                          <Select options={TableColumnTypeOptions} />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    Thêm cột
                  </Button>
                </div>
              )}
            </Form.List>
          </Form.Item>
        )}

        <div className="rounded-md bg-slate-50 p-3">
          <div className="mb-2 text-xs font-semibold text-slate-600">Điều kiện hiển thị (Tùy chọn)</div>
          <Row gutter={8}>
            <Col span={10}>
              <Form.Item name={['visibleCondition', 'field']} className="!mb-0">
                <Select allowClear placeholder="Khi trường..." options={otherFields} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={['visibleCondition', 'operator']} initialValue={ConditionOperator.Equal} className="!mb-0">
                <Select options={ConditionOperatorOptions} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name={['visibleCondition', 'value']} className="!mb-0">
                <Input placeholder="Giá trị so sánh" />
              </Form.Item>
            </Col>
          </Row>
        </div>
      </Form>
    </Modal>
  );
};

export default FieldConfigModal;
