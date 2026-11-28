import React, { useEffect } from 'react';
import { Col, Form, Input, Modal, Row, Select, Switch } from 'antd';
import { L } from '@/lib/abpUtility';
import { ConditionOperator, getWorkflowAstOperatorOptions, WorkflowNodeType } from '@/lib/enum';
import type { FormFieldDefinition, WorkflowEdge, WorkflowNode } from '@/services/documentTemplateService';

interface WorkflowEdgeModalProps {
  open: boolean;
  editingEdge: WorkflowEdge | null;
  nodes: WorkflowNode[];
  formFields: FormFieldDefinition[];
  onCancel: () => void;
  onSave: (edge: WorkflowEdge) => void;
}

export const WorkflowEdgeModal: React.FC<WorkflowEdgeModalProps> = ({
  open,
  editingEdge,
  nodes,
  formFields,
  onCancel,
  onSave,
}) => {
  const [form] = Form.useForm();
  const sourceId = Form.useWatch('source', form);
  const isDefault = Form.useWatch('isDefault', form);

  const sourceNode = nodes.find((n) => n.id === sourceId);
  const isConditionSource = sourceNode?.type === WorkflowNodeType.Condition;

  useEffect(() => {
    if (open) {
      if (editingEdge) {
        form.setFieldsValue({
          id: editingEdge.id,
          source: editingEdge.source,
          target: editingEdge.target,
          label: editingEdge.label,
          isDefault: editingEdge.isDefault ?? false,
          condField: editingEdge.condition?.left?.field,
          condOp: editingEdge.condition?.op || ConditionOperator.GreaterOrEqual,
          condConst: editingEdge.condition?.right?.const,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          id: `edge_${Date.now()}`,
          isDefault: false,
          condOp: ConditionOperator.GreaterOrEqual,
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
    condField?: string;
    condOp?: string;
    condConst?: string;
  }) => {
    const edge: WorkflowEdge = {
      id: values.id,
      source: values.source,
      target: values.target,
      label: values.label?.trim(),
      isDefault: isConditionSource ? !!values.isDefault : false,
    };

    if (isConditionSource && !values.isDefault && values.condField && values.condOp) {
      const rawVal = values.condConst ?? '';
      const numVal = Number(rawVal);
      const parsedConst = rawVal !== '' && !Number.isNaN(numVal) ? numVal : rawVal;

      edge.condition = {
        op: values.condOp,
        left: { field: values.condField },
        right: { const: parsedConst },
      };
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
      width={600}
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
          <div className="rounded-md bg-amber-50 p-3">
            <Form.Item name="isDefault" label={L('IsDefaultBranch')} valuePropName="checked">
              <Switch />
            </Form.Item>

            {!isDefault && (
              <Row gutter={8}>
                <Col span={10}>
                  <Form.Item
                    name="condField"
                    label={L('FieldKey')}
                    rules={[{ required: true }]}
                    className="!mb-0"
                  >
                    <Select
                      showSearch
                      optionFilterProp="label"
                      options={formFields.map((f) => ({ label: `${f.label} (${f.key})`, value: f.key }))}
                    />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="condOp" label="Op" className="!mb-0">
                    <Select options={getWorkflowAstOperatorOptions()} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="condConst"
                    label={L('CompareValue')}
                    rules={[{ required: true }]}
                    className="!mb-0"
                  >
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
            )}
          </div>
        )}
      </Form>
    </Modal>
  );
};

export default WorkflowEdgeModal;
