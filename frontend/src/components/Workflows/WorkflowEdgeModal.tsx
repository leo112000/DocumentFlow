import React, { useEffect } from 'react';
import { Alert, Button, Col, Form, Input, InputNumber, Modal, Radio, Row, Select, Switch, Tag, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { ConditionOperator, FormFieldType, getWorkflowAstOperatorOptions, WorkflowNodeType } from '@/lib/enum';
import { formatVietnameseNumber, parseVietnameseNumber } from '@/lib/formatUtility';
import type { ConditionAstNode, FormFieldDefinition, WorkflowEdge, WorkflowNode } from '@/services/documentTemplateService';

const { Text } = Typography;

interface WorkflowEdgeModalProps {
  open: boolean;
  editingEdge: WorkflowEdge | null;
  nodes: WorkflowNode[];
  edges?: WorkflowEdge[];
  formFields: FormFieldDefinition[];
  onCancel: () => void;
  onSave: (edge: WorkflowEdge) => void;
}

interface ConditionRowValue {
  field?: string;
  op?: string;
  const?: string | number;
}

function parseConditionAstToRows(condition?: ConditionAstNode): {
  logicOp: 'and' | 'or';
  conditions: ConditionRowValue[];
} {
  if (!condition) {
    return {
      logicOp: 'and',
      conditions: [{ op: ConditionOperator.GreaterOrEqual }],
    };
  }

  const opLower = (condition.op || '').toLowerCase();
  if ((opLower === 'and' || opLower === 'or') && Array.isArray(condition.children) && condition.children.length > 0) {
    return {
      logicOp: opLower as 'and' | 'or',
      conditions: condition.children.map((child) => ({
        field: child.left?.field,
        op: child.op || ConditionOperator.GreaterOrEqual,
        const: child.right?.const !== undefined && child.right?.const !== null ? String(child.right.const) : undefined,
      })),
    };
  }

  return {
    logicOp: 'and',
    conditions: [
      {
        field: condition.left?.field,
        op: condition.op || ConditionOperator.GreaterOrEqual,
        const: condition.right?.const !== undefined && condition.right?.const !== null ? String(condition.right.const) : undefined,
      },
    ],
  };
}

export const WorkflowEdgeModal: React.FC<WorkflowEdgeModalProps> = ({
  open,
  editingEdge,
  nodes,
  edges = [],
  formFields,
  onCancel,
  onSave,
}) => {
  const [form] = Form.useForm();
  const sourceId = Form.useWatch('source', form);
  const isDefault = Form.useWatch('isDefault', form);
  const watchedLogicOp = (Form.useWatch('logicOp', form) as 'and' | 'or' | undefined) || 'and';
  const watchedConditions = Form.useWatch('conditions', form) as ConditionRowValue[] | undefined;

  const sourceNode = nodes.find((n) => n.id === sourceId);
  const isConditionSource = sourceNode?.type === WorkflowNodeType.Condition;
  const otherDefaultEdge = isConditionSource
    ? edges.find((e) => e.source === sourceId && e.isDefault && e.id !== editingEdge?.id)
    : undefined;

  useEffect(() => {
    if (open) {
      if (editingEdge) {
        const parsed = parseConditionAstToRows(editingEdge.condition);
        form.setFieldsValue({
          id: editingEdge.id,
          source: editingEdge.source,
          target: editingEdge.target,
          label: editingEdge.label,
          isDefault: editingEdge.isDefault ?? false,
          logicOp: parsed.logicOp,
          conditions: parsed.conditions,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          id: `edge_${Date.now()}`,
          isDefault: false,
          logicOp: 'and',
          conditions: [{ op: ConditionOperator.GreaterOrEqual }],
        });
      }
    }
  }, [open, editingEdge, form]);

  const handleFinish = (values: {
    id: string;
    source: string;
    target: string;
    label?: string;
    isDefault?: boolean;
    logicOp?: 'and' | 'or';
    conditions?: ConditionRowValue[];
  }) => {
    const edge: WorkflowEdge = {
      id: values.id,
      source: values.source,
      target: values.target,
      label: values.label?.trim(),
      isDefault: isConditionSource ? !!values.isDefault : false,
    };

    if (isConditionSource && !values.isDefault && Array.isArray(values.conditions)) {
      const leafNodes: ConditionAstNode[] = values.conditions
        .filter((c) => c?.field && c?.op)
        .map((c) => {
          const fieldDef = formFields.find((f) => f.key === c.field);
          const rawVal = c.const ?? '';
          let parsedConst: string | number;
          if (typeof rawVal === 'number') {
            parsedConst = rawVal;
          } else {
            const strVal = String(rawVal).trim();
            const normalized = fieldDef?.type === FormFieldType.Number ? String(parseVietnameseNumber(strVal)) : strVal;
            const numVal = Number(normalized);
            parsedConst = normalized !== '' && !Number.isNaN(numVal) ? numVal : strVal;
          }
          return {
            op: c.op!,
            left: { field: c.field! },
            right: { const: parsedConst },
          };
        });

      if (leafNodes.length === 1) {
        edge.condition = leafNodes[0];
      } else if (leafNodes.length > 1) {
        edge.condition = {
          op: values.logicOp || 'and',
          children: leafNodes,
        };
      }
    }

    onSave(edge);
  };

  const nodeOptions = nodes.map((n) => ({
    label: `${n.label || n.id} (${n.type})`,
    value: n.id,
  }));

  return (
    <Modal
      open={open}
      title={editingEdge ? L('EdgeModalEdit') : L('EdgeModalAdd')}
      width={980}
      style={{ maxWidth: '95vw' }}
      okText={L('Confirm')}
      cancelText={L('Cancel')}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Form.Item name="id" hidden>
          <Input />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="source" label={L('SourceNode')} rules={[{ required: true }]}>
              <Select showSearch optionFilterProp="label" options={nodeOptions} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="target" label={L('TargetNode')} rules={[{ required: true }]}>
              <Select showSearch optionFilterProp="label" options={nodeOptions} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="label" label={L('FieldLabel')}>
          <Input />
        </Form.Item>

        {isConditionSource && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-3">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-slate-800">{L('IsDefaultBranch')}</div>
                <Text type="secondary" className="block text-xs">
                  Kiểm tra các nhánh có điều kiện trước; nếu không nhánh nào khớp sẽ đi theo nhánh Mặc định.
                </Text>
              </div>
              <Form.Item name="isDefault" valuePropName="checked" className="!mb-0">
                <Switch />
              </Form.Item>
            </div>
            {isDefault && otherDefaultEdge && (
              <Alert
                type="warning"
                showIcon
                message={`Bước này đã có một nhánh Mặc định khác tới "${
                  nodes.find((n) => n.id === otherDefaultEdge.target)?.label || otherDefaultEdge.target
                }". Mỗi bước điều kiện chỉ nên có 1 nhánh Mặc định.`}
              />
            )}

            {!isDefault && (
              <div className="space-y-3 pt-1">
                {(watchedConditions?.length ?? 0) > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2">
                    <span className="text-xs font-medium text-slate-600">
                      Khi có nhiều điều kiện, nhánh này đúng khi:
                    </span>
                    <Form.Item name="logicOp" className="!mb-0">
                      <Radio.Group optionType="button" buttonStyle="solid" size="small">
                        <Radio.Button value="and">Thỏa mãn TẤT CẢ (VÀ)</Radio.Button>
                        <Radio.Button value="or">Chỉ cần 1 điều kiện (HOẶC)</Radio.Button>
                      </Radio.Group>
                    </Form.Item>
                  </div>
                )}

                <Form.List name="conditions">
                  {(fields, { add, remove }) => (
                    <div className="space-y-2.5">
                      {fields.map(({ key, name, ...restField }, index) => {
                        const rowFieldKey = watchedConditions?.[name]?.field;
                        const rowFieldDef = formFields.find((f) => f.key === rowFieldKey);
                        const isNumberField = rowFieldDef?.type === FormFieldType.Number;

                        return (
                          <React.Fragment key={key}>
                            {index > 0 && (
                              <div className="flex items-center gap-2 px-1">
                                <div className="h-px flex-1 bg-amber-200/80" />
                                <Tag color={watchedLogicOp === 'and' ? 'blue' : 'purple'} className="!m-0 text-[11px] font-semibold">
                                  {watchedLogicOp === 'and' ? 'VÀ' : 'HOẶC'}
                                </Tag>
                                <div className="h-px flex-1 bg-amber-200/80" />
                              </div>
                            )}
                            <Row gutter={10} align="bottom">
                              <Col span={10}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'field']}
                                  label={index === 0 ? L('FieldKey') : undefined}
                                  rules={[{ required: true, message: 'Chọn trường' }]}
                                  className="!mb-0"
                                >
                                  <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder="Chọn trường"
                                    options={formFields.map((f) => ({ label: `${f.label} (${f.key})`, value: f.key }))}
                                  />
                                </Form.Item>
                              </Col>
                              <Col span={7}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'op']}
                                  label={index === 0 ? 'Toán tử' : undefined}
                                  rules={[{ required: true }]}
                                  className="!mb-0"
                                >
                                  <Select options={getWorkflowAstOperatorOptions()} />
                                </Form.Item>
                              </Col>
                              <Col span={fields.length > 1 ? 6 : 7}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'const']}
                                  label={index === 0 ? L('CompareValue') : undefined}
                                  rules={[{ required: true, message: 'Nhập giá trị' }]}
                                  className="!mb-0"
                                >
                                  {isNumberField ? (
                                    <InputNumber
                                      className="!w-full"
                                      placeholder="vd: 5.000.000"
                                      formatter={(val) => formatVietnameseNumber(val)}
                                      parser={(val) => parseVietnameseNumber(val)}
                                    />
                                  ) : (
                                    <Input placeholder="Nhập giá trị so sánh" />
                                  )}
                                </Form.Item>
                              </Col>
                              {fields.length > 1 && (
                                <Col span={1} className="flex justify-end">
                                  <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => remove(name)}
                                  />
                                </Col>
                              )}
                            </Row>
                          </React.Fragment>
                        );
                      })}

                      <Button
                        type="dashed"
                        size="middle"
                        icon={<PlusOutlined />}
                        onClick={() => {
                          const lastField = watchedConditions?.[fields.length - 1]?.field;
                          add({ field: lastField, op: ConditionOperator.LessOrEqual });
                        }}
                        block
                        className="!mt-2"
                      >
                        Thêm điều kiện
                      </Button>
                    </div>
                  )}
                </Form.List>
              </div>
            )}
          </div>
        )}
      </Form>
    </Modal>
  );
};

export default WorkflowEdgeModal;
