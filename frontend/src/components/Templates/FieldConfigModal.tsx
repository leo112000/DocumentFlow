import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Input, InputNumber, Modal, Row, Select, Switch, Tooltip } from 'antd';
import { DeleteOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { formatVietnameseNumber, parseVietnameseNumber } from '@/lib/formatUtility';
import {
  ConditionOperator,
  FormFieldType,
  getConditionOperatorOptions,
  getFormFieldTypeOptions,
  getTableColumnTypeOptions,
} from '@/lib/enum';
import type { FormFieldDefinition } from '@/services/documentTemplateService';

export const removeVietnameseTones = (str: string): string => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

export const slugifyToCamelCase = (label: string): string => {
  if (!label) return '';
  const clean = removeVietnameseTones(label)
    .replace(/[^a-zA-Z0-9\s_]/g, ' ')
    .trim();
  const words = clean.split(/[\s_]+/).filter(Boolean);
  if (words.length === 0) return '';
  return words
    .map((w, idx) => {
      const lower = w.toLowerCase();
      if (idx === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
};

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
  const [isKeyTouched, setIsKeyTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setIsKeyTouched(false);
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

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLabel = e.target.value;
    if (!editingField && !isKeyTouched) {
      const generated = slugifyToCamelCase(newLabel);
      form.setFieldsValue({ key: generated });
    }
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
              <Input
                placeholder="vd: Họ và tên, Tổng tiền, Ngày vào làm"
                onChange={handleLabelChange}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="key"
              label={
                <span className="flex items-center justify-between w-full">
                  <span>{L('FieldKey')}</span>
                  {!editingField && (
                    <Tooltip title="Tự động sinh mã camelCase từ tên trường">
                      <Button
                        type="link"
                        size="small"
                        icon={<ThunderboltOutlined />}
                        className="!p-0 !h-auto text-xs text-sky-600"
                        onClick={() => {
                          const label = form.getFieldValue('label');
                          if (label) {
                            form.setFieldsValue({ key: slugifyToCamelCase(label) });
                            setIsKeyTouched(false);
                          }
                        }}
                      >
                        Tự động sinh
                      </Button>
                    </Tooltip>
                  )}
                </span>
              }
              rules={[
                { required: true },
                { pattern: /^[a-zA-Z0-9_]+$/, message: 'Mã trường chỉ gồm chữ cái, số và dấu gạch dưới' },
              ]}
              extra={!editingField ? 'Tự động tạo camelCase từ Tên trường (có thể tự chỉnh sửa)' : undefined}
            >
              <Input
                disabled={!!editingField}
                placeholder="vd: hoVaTen, tongTien..."
                onChange={(e) => {
                  if (e.target.value) {
                    setIsKeyTouched(true);
                  } else {
                    setIsKeyTouched(false);
                  }
                }}
              />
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
              <InputNumber
                className="w-full"
                formatter={formatVietnameseNumber}
                parser={parseVietnameseNumber}
              />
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
                <InputNumber
                  className="w-full"
                  formatter={formatVietnameseNumber}
                  parser={parseVietnameseNumber}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="max" label={L('MaxValue')}>
                <InputNumber
                  className="w-full"
                  formatter={formatVietnameseNumber}
                  parser={parseVietnameseNumber}
                />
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
                          <Input
                            placeholder={L('OptionLabel')}
                            onChange={(e) => {
                              const currentKey = form.getFieldValue(['columns', name, 'key']);
                              if (!currentKey) {
                                form.setFieldValue(['columns', name, 'key'], slugifyToCamelCase(e.target.value));
                              }
                            }}
                          />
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
