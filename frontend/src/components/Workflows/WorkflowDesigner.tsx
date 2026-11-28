import React, { useEffect, useState } from 'react';
import { Button, Card, Col, List, Popover, Row, Space, Tag, Typography } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  HolderOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import WorkflowEdgeModal from '@/components/Workflows/WorkflowEdgeModal';
import WorkflowFlowPreview from '@/components/Workflows/WorkflowFlowPreview';
import WorkflowNodeModal from '@/components/Workflows/WorkflowNodeModal';
import { L } from '@/lib/abpUtility';
import { formatVietnameseNumber } from '@/lib/formatUtility';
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
          { id: 'start', type: WorkflowNodeType.Start, label: L('NodeStart') },
          { id: 'end', type: WorkflowNodeType.End, label: L('NodeEnd') },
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
        { id: 'start', type: WorkflowNodeType.Start, label: L('NodeStart') },
        {
          id: 'step_1',
          type: WorkflowNodeType.Approval,
          label: L('NodeApproval'),
          approvalMode: ApprovalMode.Any,
          assigneeConfig: { type: AssigneeType.CreatorOuRole, roleName: 'Admin' },
        },
        { id: 'end', type: WorkflowNodeType.End, label: L('NodeEnd') },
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
      <div className="mb-3 flex items-center justify-end">
        <Popover
          trigger="hover"
          placement="bottomRight"
          content={
            <div className="w-[780px] max-w-[85vw] [&_.ant-card]:!mb-0 [&_.ant-card]:!border-0">
              <WorkflowFlowPreview workflow={value} />
            </div>
          }
        >
          <Button icon={<EyeOutlined />}>
            {L('WorkflowPreview') !== 'WorkflowPreview'
              ? L('WorkflowPreview')
              : 'Sơ đồ luồng quy trình (Preview)'}
          </Button>
        </Popover>
      </div>

      {!readOnly && value.edges.length === 0 && value.nodes.length <= 2 && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 p-4">
          <Text>{L('QuickInitFlow')}</Text>
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={handleInitQuickFlow}>
            {L('QuickInitFlow')}
          </Button>
        </div>
      )}

      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            className="border-slate-200 bg-white shadow-xs"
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
            <div className="space-y-1.5">
              {value.nodes.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">{L('NoStepsYet') || 'Chưa có bước nào'}</div>
              ) : (
                value.nodes.map((node, idx) => {
                  const meta = WorkflowNodeTypeKey[node.type] || { key: node.type, color: 'default' };
                  const isFixedEdge =
                    node.type === WorkflowNodeType.Start || node.type === WorkflowNodeType.End;
                  const canDrag = !readOnly && !isFixedEdge;

                  return (
                    <div
                      key={node.id}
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
                      className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 transition-colors hover:border-sky-300 ${
                        draggedIndex === idx ? 'opacity-40' : ''
                      } ${
                        dragOverIndex === idx && draggedIndex !== idx
                          ? 'border-t-2 border-sky-500 bg-sky-50/50'
                          : ''
                      } ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'bg-slate-50/60'}`}
                    >
                      {canDrag ? (
                        <HolderOutlined className="text-slate-400 hover:text-slate-600 shrink-0 text-sm" />
                      ) : (
                        <span className="w-3.5 shrink-0" />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Tag color={meta.color} className="!mr-0 !px-1.5 !py-0 text-[10px] leading-4 font-semibold">
                            {L(meta.key)}
                          </Tag>
                          <span className="font-semibold text-xs sm:text-sm text-slate-900 leading-tight">
                            {node.label || node.id}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 truncate">
                          {node.type === WorkflowNodeType.Approval && node.assigneeConfig ? (
                            <span>
                              {L(AssigneeTypeKey[node.assigneeConfig.type])}
                              {node.assigneeConfig.roleName ? ` (${node.assigneeConfig.roleName})` : ''}
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] text-slate-400">ID: {node.id}</span>
                          )}
                        </div>
                      </div>

                      {!readOnly && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            size="small"
                            type="text"
                            className="!h-7 !w-7 !p-0 text-slate-500 hover:!text-sky-600"
                            icon={<EditOutlined className="text-xs" />}
                            onClick={() => {
                              setEditingNode(node);
                              setNodeModalOpen(true);
                            }}
                          />
                          {!isFixedEdge && (
                            <Button
                              size="small"
                              type="text"
                              danger
                              className="!h-7 !w-7 !p-0 text-slate-400 hover:!text-rose-600"
                              icon={<DeleteOutlined className="text-xs" />}
                              onClick={() => handleDeleteNode(node.id)}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            size="small"
            className="border-slate-200 bg-white shadow-xs"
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
            <div className="space-y-1.5">
              {value.edges.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">{L('NoEdgesYet')}</div>
              ) : (
                value.edges.map((edge) => (
                  <div
                    key={edge.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 transition-colors hover:border-sky-300"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1 text-xs">
                        <Tag className="!mr-0 !px-1.5 !py-0 text-[10px]">{getNodeName(edge.source)}</Tag>
                        <span className="text-slate-400">→</span>
                        <Tag color="blue" className="!mr-0 !px-1.5 !py-0 text-[10px] font-semibold">
                          {getNodeName(edge.target)}
                        </Tag>
                        {edge.isDefault && (
                          <Tag color="orange" className="!mr-0 !px-1.5 !py-0 text-[10px]">
                            Mặc định
                          </Tag>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 truncate">
                        {edge.condition ? (
                          <span>
                            Điều kiện: {edge.condition.left?.field} {edge.condition.op}{' '}
                            {typeof edge.condition.right?.const === 'number' ||
                            (!Number.isNaN(Number(edge.condition.right?.const)) &&
                              edge.condition.right?.const !== '' &&
                              edge.condition.right?.const !== null &&
                              edge.condition.right?.const !== undefined)
                              ? formatVietnameseNumber(edge.condition.right.const as any)
                              : String(edge.condition.right?.const ?? '')}
                          </span>
                        ) : edge.label ? (
                          <span>Nhãn: {edge.label}</span>
                        ) : null}
                      </div>
                    </div>

                    {!readOnly && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                          size="small"
                          type="text"
                          className="!h-7 !w-7 !p-0 text-slate-500 hover:!text-sky-600"
                          icon={<EditOutlined className="text-xs" />}
                          onClick={() => {
                            setEditingEdge(edge);
                            setEdgeModalOpen(true);
                          }}
                        />
                        <Button
                          size="small"
                          type="text"
                          danger
                          className="!h-7 !w-7 !p-0 text-slate-400 hover:!text-rose-600"
                          icon={<DeleteOutlined className="text-xs" />}
                          onClick={() =>
                            onChange({ ...value, edges: value.edges.filter((e) => e.id !== edge.id) })
                          }
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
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
