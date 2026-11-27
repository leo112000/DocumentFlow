import React, { useEffect, useState } from 'react';
import { Button, Card, Col, List, Row, Space, Tag, Typography } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  HolderOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import WorkflowEdgeModal from '@/components/Workflows/WorkflowEdgeModal';
import WorkflowFlowPreview from '@/components/Workflows/WorkflowFlowPreview';
import WorkflowNodeModal from '@/components/Workflows/WorkflowNodeModal';
import { L } from '@/lib/abpUtility';
import {
  ApprovalMode,
  AssigneeType,
  AssigneeTypeKey,
  WorkflowNodeType,
  WorkflowNodeTypeKey,
} from '@/lib/enum';
import { roleService, userService } from '@/services/abpServices';
import { organizationUnitService } from '@/services/organizationUnitService';
import type {
  FormFieldDefinition,
  WorkflowDefinitionModel,
  WorkflowEdge,
  WorkflowNode,
} from '@/services/documentTemplateService';

const { Text } = Typography;

interface WorkflowDesignerProps {
  value: WorkflowDefinitionModel;
  onChange: (next: WorkflowDefinitionModel) => void;
  formFields: FormFieldDefinition[];
  readOnly?: boolean;
}

export const WorkflowDesigner: React.FC<WorkflowDesignerProps> = ({
  value,
  onChange,
  formFields,
  readOnly,
}) => {
  const [users, setUsers] = useState<{ id: number; userName: string; fullName: string }[]>([]);
  const [roles, setRoles] = useState<{ id: number; name: string; displayName: string }[]>([]);
  const [ous, setOus] = useState<{ id: number; displayName: string }[]>([]);

  const [nodeModalOpen, setNodeModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<WorkflowNode | null>(null);

  const [edgeModalOpen, setEdgeModalOpen] = useState(false);
  const [editingEdge, setEditingEdge] = useState<WorkflowEdge | null>(null);

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!readOnly && value.nodes.length === 0) {
      onChange({
        nodes: [
          { id: 'start', type: WorkflowNodeType.Start, label: 'Bắt đầu' },
          { id: 'end', type: WorkflowNodeType.End, label: 'Hoàn tất' },
        ],
        edges: [],
      });
    }
  }, [readOnly, value.nodes.length, onChange]);

  useEffect(() => {
    Promise.all([
      userService.getAll({ skipCount: 0, maxResultCount: 100 }),
      roleService.getAll({ skipCount: 0, maxResultCount: 100 }),
      organizationUnitService.getAll(),
    ]).then(([uRes, rRes, ouRes]) => {
      setUsers(uRes.items);
      setRoles(rRes.items);
      setOus(ouRes);
    });
  }, []);

  const handleInitQuickFlow = () => {
    onChange({
      nodes: [
        { id: 'start', type: WorkflowNodeType.Start, label: 'Bắt đầu' },
        {
          id: 'step_1',
          type: WorkflowNodeType.Approval,
          label: 'Trưởng phòng phê duyệt',
          approvalMode: ApprovalMode.Any,
          assigneeConfig: { type: AssigneeType.CreatorOuRole, roleName: 'Admin' },
        },
        { id: 'end', type: WorkflowNodeType.End, label: 'Hoàn tất' },
      ],
      edges: [
        { id: 'e_1', source: 'start', target: 'step_1' },
        { id: 'e_2', source: 'step_1', target: 'end' },
      ],
    });
  };

  const handleSaveNode = (node: WorkflowNode) => {
    const exists = value.nodes.some((n) => n.id === node.id);
    let nextNodes: WorkflowNode[];
    if (exists) {
      nextNodes = value.nodes.map((n) => (n.id === node.id ? node : n));
    } else {
      const endIndex = value.nodes.findIndex((n) => n.type === WorkflowNodeType.End);
      if (endIndex >= 0) {
        nextNodes = [...value.nodes];
        nextNodes.splice(endIndex, 0, node);
      } else {
        nextNodes = [...value.nodes, node];
      }
    }
    onChange({ ...value, nodes: nextNodes });
    setNodeModalOpen(false);
  };

  const handleDropNode = (targetIndex: number) => {
    const targetNode = value.nodes[targetIndex];
    if (
      draggedIndex === null ||
      draggedIndex === targetIndex ||
      !targetNode ||
      targetNode.type === WorkflowNodeType.Start ||
      targetNode.type === WorkflowNodeType.End
    ) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const updated = [...value.nodes];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onChange({ ...value, nodes: updated });
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDeleteNode = (nodeId: string) => {
    onChange({
      nodes: value.nodes.filter((n) => n.id !== nodeId),
      edges: value.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
    });
  };

  const handleSaveEdge = (edge: WorkflowEdge) => {
    const exists = value.edges.some((e) => e.id === edge.id);
    const nextEdges = exists
      ? value.edges.map((e) => (e.id === edge.id ? edge : e))
      : [...value.edges, edge];
    onChange({ ...value, edges: nextEdges });
    setEdgeModalOpen(false);
  };

  const getNodeName = (id: string) => {
    const n = value.nodes.find((item) => item.id === id);
    return n ? n.label || n.id : id;
  };

  return (
    <div>
      <WorkflowFlowPreview workflow={value} />

      {!readOnly && value.edges.length === 0 && value.nodes.length <= 2 && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 p-4">
          <Text>{L('QuickInitFlow')}</Text>
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={handleInitQuickFlow}>
            {L('QuickInitFlow')}
          </Button>
        </div>
      )}

      <Row gutter={16}>
        <Col xs={24} lg={12}>
          <Card
            title={`${L('WorkflowStepsTitle')} (${value.nodes.length})`}
            extra={
              !readOnly && (
                <Button
                  size="small"
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setEditingNode(null);
                    setNodeModalOpen(true);
                  }}
                >
                  {L('AddNode')}
                </Button>
              )
            }
          >
            <List
              dataSource={value.nodes}
              renderItem={(node, idx) => {
                const meta = WorkflowNodeTypeKey[node.type] || { key: node.type, color: 'default' };
                const isFixedEdge =
                  node.type === WorkflowNodeType.Start || node.type === WorkflowNodeType.End;
                const canDrag = !readOnly && !isFixedEdge;

                return (
                  <List.Item
                    draggable={canDrag}
                    onDragStart={() => canDrag && setDraggedIndex(idx)}
                    onDragOver={(e) => {
                      if (!canDrag) return;
                      e.preventDefault();
                      if (dragOverIndex !== idx) setDragOverIndex(idx);
                    }}
                    onDrop={() => canDrag && handleDropNode(idx)}
                    onDragEnd={() => {
                      setDraggedIndex(null);
                      setDragOverIndex(null);
                    }}
                    className={`rounded px-2 transition-colors ${
                      draggedIndex === idx ? 'opacity-40' : ''
                    } ${
                      dragOverIndex === idx && draggedIndex !== idx
                        ? 'border-t-2 border-indigo-500 bg-indigo-50/50'
                        : ''
                    } ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'bg-slate-50/60'}`}
                    actions={
                      !readOnly
                        ? [
                            <Button
                              key="edit"
                              size="small"
                              type="text"
                              icon={<EditOutlined />}
                              onClick={() => {
                                setEditingNode(node);
                                setNodeModalOpen(true);
                              }}
                            />,
                            ...(!isFixedEdge
                              ? [
                                  <Button
                                    key="del"
                                    size="small"
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleDeleteNode(node.id)}
                                  />,
                                ]
                              : []),
                          ]
                        : undefined
                    }
                  >
                    <List.Item.Meta
                      avatar={
                        canDrag ? (
                          <HolderOutlined className="mt-2 text-base text-slate-400" />
                        ) : undefined
                      }
                      title={
                        <Space>
                          <Tag color={meta.color}>{L(meta.key)}</Tag>
                          <span className="font-medium">{node.label || node.id}</span>
                        </Space>
                      }
                      description={
                        node.type === WorkflowNodeType.Approval && node.assigneeConfig ? (
                          <Text type="secondary" className="text-xs">
                            {L(AssigneeTypeKey[node.assigneeConfig.type])}
                            {node.assigneeConfig.roleName ? ` (${node.assigneeConfig.roleName})` : ''}
                          </Text>
                        ) : (
                          <Text type="secondary" className="text-xs">
                            ID: {node.id}
                          </Text>
                        )
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={`${L('WorkflowEdgesTitle')} (${value.edges.length})`}
            extra={
              !readOnly && (
                <Button
                  size="small"
                  type="primary"
                  icon={<PlusOutlined />}
                  disabled={value.nodes.length < 2}
                  onClick={() => {
                    setEditingEdge(null);
                    setEdgeModalOpen(true);
                  }}
                >
                  {L('AddEdge')}
                </Button>
              )
            }
          >
            <List
              dataSource={value.edges}
              locale={{ emptyText: 'Chưa có kết nối nào.' }}
              renderItem={(edge) => (
                <List.Item
                  actions={
                    !readOnly
                      ? [
                          <Button
                            key="edit"
                            size="small"
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => {
                              setEditingEdge(edge);
                              setEdgeModalOpen(true);
                            }}
                          />,
                          <Button
                            key="del"
                            size="small"
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() =>
                              onChange({ ...value, edges: value.edges.filter((e) => e.id !== edge.id) })
                            }
                          />,
                        ]
                      : undefined
                  }
                >
                  <List.Item.Meta
                    title={
                      <Space wrap>
                        <Tag>{getNodeName(edge.source)}</Tag>
                        <span>→</span>
                        <Tag color="blue">{getNodeName(edge.target)}</Tag>
                        {edge.isDefault && <Tag color="orange">Mặc định</Tag>}
                      </Space>
                    }
                    description={
                      edge.condition ? (
                        <Text type="secondary" className="text-xs">
                          Điều kiện: {edge.condition.left?.field} {edge.condition.op}{' '}
                          {String(edge.condition.right?.const ?? '')}
                        </Text>
                      ) : (
                        edge.label && (
                          <Text type="secondary" className="text-xs">
                            Nhãn: {edge.label}
                          </Text>
                        )
                      )
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <WorkflowNodeModal
        open={nodeModalOpen}
        editingNode={editingNode}
        users={users}
        roles={roles}
        organizationUnits={ous}
        onCancel={() => setNodeModalOpen(false)}
        onSave={handleSaveNode}
      />

      <WorkflowEdgeModal
        open={edgeModalOpen}
        editingEdge={editingEdge}
        nodes={value.nodes}
        formFields={formFields}
        onCancel={() => setEdgeModalOpen(false)}
        onSave={handleSaveEdge}
      />
    </div>
  );
};

export default WorkflowDesigner;
