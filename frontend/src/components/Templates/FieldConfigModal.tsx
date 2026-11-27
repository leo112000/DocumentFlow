import React, { useEffect } from 'react';
import { Button, Col, Form, Input, InputNumber, Modal, Row, Select, Switch } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import {
  ConditionOperator,
  FormFieldType,
  getConditionOperatorOptions,
  getFormFieldTypeOptions,
  getTableColumnTypeOptions,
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
      title={editingField ? L('FieldConfigTitle') : L('AddFieldTitle')}
      width={680}
      okText={L('Confirm')}
      cancelText={L('Cancel')}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="label" label={L('FieldLabel')} rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="key"
              label={L('FieldKey')}
              rules={[
                { required: true },
                { pattern: /^[a-zA-Z0-9_]+$/ },
              ]}
            >
              <Input disabled={!!editingField} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="type" label={L('FieldType')} rules={[{ required: true }]}>
              <Select options={getFormFieldTypeOptions()} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="required" label={L('IsRequired')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="indexed" label={L('IsIndexed')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>

        {(fieldType === FormFieldType.Text ||
          fieldType === FormFieldType.Number ||
          fieldType === FormFieldType.Dropdown) && (
          <Form.Item name="defaultValue" label={L('DefaultValue')}>
            {fieldType === FormFieldType.Number ? (
              <InputNumber className="w-full" />
            ) : (
              <Input />
            )}
          </Form.Item>
        )}

        {fieldType === FormFieldType.Text && (
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="maxLength" label={L('MaxLength')}>
                <InputNumber className="w-full" min={1} max={4000} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="pattern" label={L('RegexPattern')}>
                <Input placeholder="^[A-Z0-9]+$" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="patternMessage" label={L('RegexMessage')}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.Number && (
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="min" label={L('MinValue')}>
                <InputNumber className="w-full" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="max" label={L('MaxValue')}>
                <InputNumber className="w-full" />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.File && (
          <Row gutter={16}>
            <Col span={14}>
              <Form.Item name="allowedExtensions" label={L('AllowedExtensions')}>
                <Input placeholder=".pdf,.docx,.xlsx,.png,.jpg" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="maxSizeMb" label={L('MaxSizeMb')}>
                <InputNumber className="w-full" min={1} max={20} />
              </Form.Item>
            </Col>
          </Row>
        )}

        {fieldType === FormFieldType.Dropdown && (
          <Form.Item label={L('DropdownOptions')}>
            <Form.List name="options">
              {(fields, { add, remove }) => (
                <div className="space-y-2">
                  {fields.map(({ key, name }) => (
                    <Row key={key} gutter={8} align="middle">
                      <Col span={10}>
                        <Form.Item name={[name, 'label']} rules={[{ required: true }]} className="!mb-0">
                          <Input placeholder={L('OptionLabel')} />
                        </Form.Item>
                      </Col>
                      <Col span={10}>
                        <Form.Item name={[name, 'value']} rules={[{ required: true }]} className="!mb-0">
                          <Input placeholder={L('OptionValue')} />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    {L('AddOption')}
                  </Button>
                </div>
              )}
            </Form.List>
          </Form.Item>
        )}

        {fieldType === FormFieldType.Table && (
          <Form.Item label={L('TableColumns')}>
            <Form.List name="columns">
              {(fields, { add, remove }) => (
                <div className="space-y-2">
                  {fields.map(({ key, name }) => (
                    <Row key={key} gutter={8} align="middle">
                      <Col span={7}>
                        <Form.Item name={[name, 'label']} rules={[{ required: true }]} className="!mb-0">
                          <Input placeholder={L('OptionLabel')} />
                        </Form.Item>
                      </Col>
                      <Col span={7}>
                        <Form.Item name={[name, 'key']} rules={[{ required: true }]} className="!mb-0">
                          <Input placeholder={L('FieldKey')} />
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name={[name, 'type']} initialValue={FormFieldType.Text} className="!mb-0">
                          <Select options={getTableColumnTypeOptions()} />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    {L('AddColumn')}
                  </Button>
                </div>
              )}
            </Form.List>
          </Form.Item>
        )}

        <div className="rounded-md bg-slate-50 p-3">
          <div className="mb-2 text-xs font-semibold text-slate-600">{L('VisibleCondition')}</div>
          <Row gutter={8}>
            <Col span={10}>
              <Form.Item name={['visibleCondition', 'field']} className="!mb-0">
                <Select allowClear placeholder={L('WhenField')} options={otherFields} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name={['visibleCondition', 'operator']} initialValue={ConditionOperator.Equal} className="!mb-0">
                <Select options={getConditionOperatorOptions()} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name={['visibleCondition', 'value']} className="!mb-0">
                <Input placeholder={L('CompareValue')} />
              </Form.Item>
            </Col>
          </Row>
        </div>
      </Form>
    </Modal>
  );
};

export default FieldConfigModal;
