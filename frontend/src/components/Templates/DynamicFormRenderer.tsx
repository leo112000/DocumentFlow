import React from 'react';
import { Button, DatePicker, Form, Input, InputNumber, Select, Table, Upload, message } from 'antd';
import type { FormInstance, UploadFile } from 'antd';
import { DeleteOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { L, Lf } from '@/lib/abpUtility';
import { FormFieldType } from '@/lib/enum';
import { attachmentService } from '@/services/attachmentService';
import type { FormFieldDefinition, FormSchema, VisibleCondition } from '@/services/documentTemplateService';

export const toDayjsValue = (value: unknown): dayjs.Dayjs | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (dayjs.isDayjs(value)) return value.isValid() ? value : undefined;
  const parsed = dayjs(value as string | number | Date);
  return parsed.isValid() ? parsed : undefined;
};

export const hydrateFormData = (
  schema: FormSchema,
  rawData?: string,
): Record<string, unknown> => {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = rawData ? (JSON.parse(rawData) as Record<string, unknown>) : {};
  } catch {
    return {};
  }

  for (const field of schema.fields) {
    if (field.type === FormFieldType.Date) {
      parsed[field.key] = toDayjsValue(parsed[field.key]);
    } else if (field.type === FormFieldType.Table && Array.isArray(parsed[field.key])) {
      const dateCols = (field.columns || []).filter((c) => c.type === FormFieldType.Date);
      if (dateCols.length > 0) {
        parsed[field.key] = (parsed[field.key] as Record<string, unknown>[]).map((row) => {
          const nextRow = { ...row };
          for (const col of dateCols) {
            nextRow[col.key] = toDayjsValue(nextRow[col.key]);
          }
          return nextRow;
        });
      }
    }
  }

  return parsed;
};

interface DynamicFormRendererProps {
  schema: FormSchema;
  form: FormInstance;
  readOnly?: boolean;
}

const evaluateCondition = (cond: VisibleCondition | undefined, allValues: Record<string, unknown>): boolean => {
  if (!cond || !cond.field) return true;
  const raw = allValues[cond.field];
  const left = raw === undefined || raw === null ? '' : String(raw);
  const right = cond.value ?? '';

  switch (cond.operator) {
    case '==':
      return left === right;
    case '!=':
      return left !== right;
    case '>':
      return Number(left) > Number(right);
    case '<':
      return Number(left) < Number(right);
    default:
      return true;
  }
};

export const DynamicFormRenderer: React.FC<DynamicFormRendererProps> = ({ schema, form, readOnly }) => {
  const watchedValues = Form.useWatch([], form) || {};

  const renderFieldInput = (field: FormFieldDefinition) => {
    switch (field.type) {
      case FormFieldType.Text:
        return (
          <Input
            placeholder={field.placeholder || Lf('EnterFieldPlaceholder', field.label.toLowerCase())}
            maxLength={field.maxLength}
            disabled={readOnly}
          />
        );
      case FormFieldType.Number:
        return (
          <InputNumber
            className="w-full"
            min={field.min}
            max={field.max}
            placeholder={field.placeholder}
            disabled={readOnly}
          />
        );
      case FormFieldType.Date:
        return <DatePicker className="w-full" format="DD/MM/YYYY" disabled={readOnly} />;
      case FormFieldType.Dropdown:
        return (
          <Select
            showSearch
            optionFilterProp="label"
            placeholder={L('SelectValue')}
            options={field.options || []}
            disabled={readOnly}
            allowClear
          />
        );
      case FormFieldType.File:
        return (
          <Upload
            disabled={readOnly}
            beforeUpload={(file) => {
              const maxMb = field.maxSizeMb || 20;
              if (file.size > maxMb * 1024 * 1024) {
                message.error(Lf('FileSizeLimitExceeded', maxMb));
                return Upload.LIST_IGNORE;
              }
              if (field.allowedExtensions) {
                const allowed = field.allowedExtensions
                  .split(',')
                  .map((s) => s.trim().toLowerCase())
                  .filter(Boolean);
                const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
                if (allowed.length > 0 && !allowed.includes(ext)) {
                  message.error(Lf('AllowedExtensionsError', field.allowedExtensions));
                  return Upload.LIST_IGNORE;
                }
              }
              return true;
            }}
            customRequest={async ({ file, onSuccess, onError }) => {
              try {
                const dto = await attachmentService.upload(file as File, field.key);
                message.success(Lf('UploadedSuccessfully', dto.fileName));
                onSuccess?.({
                  id: dto.id,
                  name: dto.fileName,
                  url: attachmentService.getDownloadUrl(dto.id),
                });
              } catch (err) {
                onError?.(err as Error);
              }
            }}
            onRemove={async (file: UploadFile) => {
              const attachmentId = (file.response as { id?: string } | undefined)?.id;
              if (attachmentId) {
                await attachmentService.delete(attachmentId);
              }
              return true;
            }}
          >
            <Button icon={<UploadOutlined />} disabled={readOnly}>
              {L('SelectFile')}
            </Button>
          </Upload>
        );
      case FormFieldType.Table:
        return (
          <Form.List name={field.key}>
            {(rows, { add, remove }) => {
              const cols = (field.columns || []).map((col) => ({
                title: col.label + (col.required ? ' *' : ''),
                key: col.key,
                render: (_: unknown, row: { name: number }) => (
                  <Form.Item
                    name={[row.name, col.key]}
                    rules={col.required ? [{ required: true }] : undefined}
                    getValueProps={
                      col.type === FormFieldType.Date
                        ? (val) => ({ value: toDayjsValue(val) })
                        : undefined
                    }
                    className="!mb-0"
                  >
                    {col.type === FormFieldType.Number ? (
                      <InputNumber className="w-full" disabled={readOnly} />
                    ) : col.type === FormFieldType.Date ? (
                      <DatePicker className="w-full" format="DD/MM/YYYY" disabled={readOnly} />
                    ) : (
                      <Input disabled={readOnly} />
                    )}
                  </Form.Item>
                ),
              }));

              if (!readOnly) {
                cols.push({
                  title: '',
                  key: '_actions',
                  render: (_: unknown, row: { name: number }) => (
                    <Button
                      danger
                      type="text"
                      icon={<DeleteOutlined />}
                      onClick={() => remove(row.name)}
                    />
                  ),
                });
              }

              return (
                <div>
                  <Table
                    size="small"
                    scroll={{ x: 'max-content' }}
                    pagination={false}
                    dataSource={rows.map((r) => ({ ...r, key: r.key }))}
                    columns={cols}
                    locale={{ emptyText: L('NoRowsYet') }}
                  />
                  {!readOnly && (
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      icon={<PlusOutlined />}
                      className="mt-2"
                    >
                      {L('AddRow')}
                    </Button>
                  )}
                </div>
              );
            }}
          </Form.List>
        );
      default:
        return <Input disabled={readOnly} />;
    }
  };

  return (
    <Form form={form} layout="vertical">
      {schema.fields.map((field) => {
        if (!evaluateCondition(field.visibleCondition, watchedValues)) {
          return null;
        }

        const rules: Record<string, unknown>[] = [];
        if (field.required && field.type !== FormFieldType.Table) {
          rules.push({ required: true, message: Lf('PleaseEnterField', field.label) });
        }
        if (field.type === FormFieldType.Text && field.maxLength) {
          rules.push({ max: field.maxLength, message: Lf('MaxLengthError', field.maxLength) });
        }
        if (field.type === FormFieldType.Text && field.pattern) {
          try {
            rules.push({
              pattern: new RegExp(field.pattern),
              message: field.patternMessage || Lf('InvalidFormatError', field.label),
            });
          } catch {
            // Bỏ qua regex không hợp lệ khi đang nhập
          }
        }

        if (field.type === FormFieldType.Table) {
          return (
            <Form.Item key={field.key} label={field.label} required={field.required}>
              {renderFieldInput(field)}
            </Form.Item>
          );
        }

        return (
          <Form.Item
            key={field.key}
            name={field.key}
            label={field.label}
            initialValue={
              field.type === FormFieldType.Date
                ? toDayjsValue(field.defaultValue)
                : field.defaultValue
            }
            getValueProps={
              field.type === FormFieldType.Date
                ? (val) => ({ value: toDayjsValue(val) })
                : undefined
            }
            rules={rules}
          >
            {renderFieldInput(field)}
          </Form.Item>
        );
      })}
    </Form>
  );
};

export default DynamicFormRenderer;
