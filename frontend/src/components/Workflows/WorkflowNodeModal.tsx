import React, { useEffect } from 'react';
import { Form, Input, Modal, Radio, Select } from 'antd';
import { L } from '@/lib/abpUtility';
import {
  ApprovalMode,
  AssigneeType,
  getApprovalModeOptions,
  getAssigneeTypeOptions,
  getWorkflowNodeTypeOptions,
  WorkflowNodeType,
} from '@/lib/enum';
import type { WorkflowNode } from '@/services/documentTemplateService';

interface WorkflowNodeModalProps {
  open: boolean;
  editingNode: WorkflowNode | null;
  users: { id: number; userName: string; fullName: string }[];
  roles: { id: number; name: string; displayName: string }[];
  organizationUnits: { id: number; displayName: string }[];
  onCancel: () => void;
  onSave: (node: WorkflowNode) => void;
}

export const WorkflowNodeModal: React.FC<WorkflowNodeModalProps> = ({
  open,
  editingNode,
  users,
  roles,
  organizationUnits,
  onCancel,
  onSave,
}) => {
  const [form] = Form.useForm();
  const nodeType = Form.useWatch('type', form);
  const assigneeType = Form.useWatch(['assigneeConfig', 'type'], form);

  useEffect(() => {
    if (open) {
      if (editingNode) {
        form.setFieldsValue(editingNode);
      } else {
        form.resetFields();
        form.setFieldsValue({
          id: `node_${Date.now()}`,
          type: WorkflowNodeType.Approval,
          approvalMode: ApprovalMode.Any,
          assigneeConfig: { type: AssigneeType.CreatorOuRole },
        });
      }
    }
  }, [open, editingNode, form]);

  const handleFinish = (values: WorkflowNode) => {
    const cleaned: WorkflowNode = {
      id: values.id.trim(),
      type: values.type,
      label: values.label?.trim(),
      position: editingNode?.position,
    };
    if (values.type === WorkflowNodeType.Approval) {
      cleaned.approvalMode = values.approvalMode ?? ApprovalMode.Any;
      cleaned.assigneeConfig = values.assigneeConfig;
    }
    onSave(cleaned);
  };

  const allNodeOptions = getWorkflowNodeTypeOptions();

  return (
    <Modal
      open={open}
      title={editingNode ? L('NodeConfigTitle') : L('AddNodeTitle')}
      width={600}
      okText={L('Confirm')}
      cancelText={L('Cancel')}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Form.Item name="id" label="ID" rules={[{ required: true }]}>
          <Input disabled={!!editingNode} />
        </Form.Item>

        <Form.Item name="type" label={L('NodeType')} rules={[{ required: true }]}>
          <Select
            options={
              editingNode
                ? allNodeOptions
                : allNodeOptions.filter(
                    (opt) => opt.value !== WorkflowNodeType.Start && opt.value !== WorkflowNodeType.End
                  )
            }
            disabled={!!editingNode}
          />
        </Form.Item>

        <Form.Item
          name="label"
          label={L('FieldLabel')}
          rules={nodeType === WorkflowNodeType.Approval ? [{ required: true }] : undefined}
        >
          <Input />
        </Form.Item>

        {nodeType === WorkflowNodeType.Approval && (
          <>
            <Form.Item name="approvalMode" label={L('ApprovalMode')}>
              <Radio.Group options={getApprovalModeOptions()} className="flex flex-wrap gap-4" />
            </Form.Item>

            <Form.Item
              name={['assigneeConfig', 'type']}
              label={L('AssigneeType')}
              rules={[{ required: true }]}
            >
              <Select options={getAssigneeTypeOptions()} />
            </Form.Item>

            {assigneeType === AssigneeType.SpecificUsers && (
              <Form.Item
                name={['assigneeConfig', 'userIds']}
                label={L('AssigneeSpecificUsers')}
                rules={[{ required: true }]}
              >
                <Select
                  mode="multiple"
                  showSearch
                  optionFilterProp="label"
                  options={users.map((u) => ({
                    label: `${u.fullName || u.userName} (${u.userName})`,
                    value: u.id,
                  }))}
                />
              </Form.Item>
            )}

            {(assigneeType === AssigneeType.OrganizationUnit || assigneeType === AssigneeType.SpecificOuRole) && (
              <Form.Item
                name={['assigneeConfig', 'organizationUnitId']}
                label={L('AssigneeOu')}
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={organizationUnits.map((ou) => ({
                    label: ou.displayName,
                    value: ou.id,
                  }))}
                />
              </Form.Item>
            )}

            {(assigneeType === AssigneeType.Role ||
              assigneeType === AssigneeType.CreatorOuRole ||
              assigneeType === AssigneeType.SpecificOuRole) && (
              <Form.Item
                name={['assigneeConfig', 'roleName']}
                label={L('AssigneeRole')}
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={roles.map((r) => ({
                    label: `${r.displayName} (${r.name})`,
                    value: r.name,
                  }))}
                />
              </Form.Item>
            )}
          </>
        )}
      </Form>
    </Modal>
  );
};

export default WorkflowNodeModal;
