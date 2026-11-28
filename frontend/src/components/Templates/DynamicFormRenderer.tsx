import React from 'react';
import { Button, DatePicker, Form, Input, InputNumber, Select, Table, Upload, message } from 'antd';
import type { FormInstance, UploadFile } from 'antd';
import {
  DeleteOutlined,
  DownloadOutlined,
  PaperClipOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { L, Lf } from '@/lib/abpUtility';
import { FormFieldType } from '@/lib/enum';
import { formatVietnameseNumber, parseVietnameseNumber } from '@/lib/formatUtility';
import { attachmentService, type DocumentAttachmentDto } from '@/services/attachmentService';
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
  attachments?: DocumentAttachmentDto[],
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
    } else if (field.type === FormFieldType.File) {
      const fieldAtts = (attachments || []).filter(
        (a) => a.fieldKey === field.key || (!a.fieldKey && (attachments || []).length === 1),
      );
      if (fieldAtts.length > 0) {
        parsed[field.key] = fieldAtts.map((a) => ({
          uid: a.id,
          name: a.fileName,
          status: 'done' as const,
          size: a.sizeBytes,
          url: attachmentService.getDownloadUrl(a.id),
          response: {
            id: a.id,
            name: a.fileName,
            url: attachmentService.getDownloadUrl(a.id),
          },
        }));
      }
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
  attachments?: DocumentAttachmentDto[];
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

export const DynamicFormRenderer: React.FC<DynamicFormRendererProps> = ({
  schema,
  form,
  readOnly,
  attachments,
}) => {
  const watchedValues = Form.useWatch([], form) || {};

  const getFilesForField = (fieldKey: string) => {
    const result: Array<{ id?: string; name: string; url?: string; sizeBytes?: number }> = [];

    if (attachments && attachments.length > 0) {
      attachments
        .filter((a) => a.fieldKey === fieldKey || (!a.fieldKey && attachments.length === 1))
        .forEach((a) => {
          result.push({
            id: a.id,
            name: a.fileName,
            url: attachmentService.getDownloadUrl(a.id),
            sizeBytes: a.sizeBytes,
          });
        });
    }

    const val = watchedValues[fieldKey] || form.getFieldValue(fieldKey);
    if (val) {
      const list = Array.isArray(val)
        ? val
        : Array.isArray(val?.fileList)
          ? val.fileList
          : [val];

      list.forEach((item: any) => {
        const id = item.response?.id || item.id || item.uid;
        const name = item.response?.name || item.name || item.fileName;
        const url =
          item.response?.url || item.url || (id ? attachmentService.getDownloadUrl(id) : undefined);
        if (name && !result.some((r) => (id && r.id === id) || r.name === name)) {
          result.push({
            id,
            name,
            url,
            sizeBytes: item.size || item.sizeBytes,
          });
        }
      });
    }

    return result;
  };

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
          <InputNumber<number>
            className="w-full"
            min={field.min}
            max={field.max}
            placeholder={field.placeholder}
            disabled={readOnly}
            formatter={(val) => formatVietnameseNumber(val)}
            parser={(val) => parseVietnameseNumber(val)}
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
      case FormFieldType.File: {
        if (readOnly) {
          const files = getFilesForField(field.key);
          if (files.length === 0) {
            return (
              <div className="rounded border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs text-slate-400 italic">
                {L('NoAttachment')}
              </div>
            );
          }

          return (
            <div className="space-y-2">
              {files.map((file, idx) => (
                <div
                  key={file.id || idx}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5 shadow-xs transition hover:border-sky-300 hover:bg-sky-50/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 text-base">
                      <PaperClipOutlined />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs sm:text-sm font-medium text-slate-800" title={file.name}>
                        {file.name}
                      </div>
                      {file.sizeBytes !== undefined && file.sizeBytes > 0 && (
                        <div className="text-[11px] text-slate-400">
                          {file.sizeBytes / 1024 / 1024 >= 1
                            ? `${(file.sizeBytes / 1024 / 1024).toFixed(2)} MB`
                            : `${Math.ceil(file.sizeBytes / 1024)} KB`}
                        </div>
                      )}
                    </div>
                  </div>
                  {file.url && (
                    <Button
                      type="link"
                      size="small"
                      icon={<DownloadOutlined />}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 !text-sky-600 font-medium"
                    >
                      {L('Download')}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          );
        }

        return (
          <Upload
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
            <Button icon={<UploadOutlined />}>
              {L('SelectFile')}
            </Button>
          </Upload>
        );
      }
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
                      <InputNumber<number>
                        className="w-full"
                        disabled={readOnly}
                        formatter={(val) => formatVietnameseNumber(val)}
                        parser={(val) => parseVietnameseNumber(val)}
                      />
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
            valuePropName={field.type === FormFieldType.File ? 'fileList' : undefined}
            getValueFromEvent={
              field.type === FormFieldType.File
                ? (e: unknown) => {
                    if (Array.isArray(e)) return e;
                    return (e as { fileList?: UploadFile[] })?.fileList;
                  }
                : undefined
            }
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
