import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type OnNodeDrag,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Button, Card, Col, Popover, Row, Segmented, Space, Tag, Tooltip, Typography } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BranchesOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  ForkOutlined,
  HolderOutlined,
  MergeCellsOutlined,
  PlusOutlined,
  ThunderboltOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import WorkflowCanvasEdge, { type WorkflowFlowEdge } from '@/components/Workflows/WorkflowCanvasEdge';
import WorkflowCanvasNode, { type WorkflowFlowNode } from '@/components/Workflows/WorkflowCanvasNode';
import WorkflowEdgeModal from '@/components/Workflows/WorkflowEdgeModal';
import WorkflowFlowPreview from '@/components/Workflows/WorkflowFlowPreview';
import WorkflowNodeModal from '@/components/Workflows/WorkflowNodeModal';
import {
  computeAutoLayout,
  formatConditionText,
  getNextNodePosition,
  hasValidPosition,
  validateWorkflowVisualHints,
} from '@/components/Workflows/workflowLayout';
import { L } from '@/lib/abpUtility';
import {
  ApprovalMode,
  AssigneeType,
  AssigneeTypeKey,
  WorkflowNodeType,
  WorkflowNodeTypeKey,
} from '@/lib/enum';
import { documentTemplateService } from '@/services/documentTemplateService';
import type {
  FormFieldDefinition,
  WorkflowDefinitionModel,
  WorkflowEdge,
  WorkflowNode,
} from '@/services/documentTemplateService';

const { Text } = Typography;

const nodeTypes = { workflowNode: WorkflowCanvasNode };
const edgeTypes = { workflowEdge: WorkflowCanvasEdge };

interface WorkflowDesignerProps {
  value: WorkflowDefinitionModel;
  onChange: (next: WorkflowDefinitionModel) => void;
  formFields: FormFieldDefinition[];
  readOnly?: boolean;
}

const WorkflowDesignerInner: React.FC<WorkflowDesignerProps> = ({
  value,
  onChange,
  formFields,
  readOnly,
}) => {
  const { fitView } = useReactFlow();
  const [viewMode, setViewMode] = useState<'canvas' | 'list'>('canvas');
  const [users, setUsers] = useState<{ id: number; userName: string; fullName: string }[]>([]);
  const [roles, setRoles] = useState<{ id: number; name: string; displayName: string }[]>([]);
  const [ous, setOus] = useState<{ id: number; displayName: string }[]>([]);

  const [nodeModalOpen, setNodeModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<WorkflowNode | null>(null);

  const [edgeModalOpen, setEdgeModalOpen] = useState(false);
  const [editingEdge, setEditingEdge] = useState<WorkflowEdge | null>(null);

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [draggedEdgeIndex, setDraggedEdgeIndex] = useState<number | null>(null);
  const [dragOverEdgeIndex, setDragOverEdgeIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!readOnly && value.nodes.length === 0) {
      onChange({
        nodes: [
          { id: 'start', type: WorkflowNodeType.Start, label: L('NodeStart'), position: { x: 60, y: 200 } },
          { id: 'end', type: WorkflowNodeType.End, label: L('NodeEnd'), position: { x: 620, y: 200 } },
        ],
        edges: [],
      });
    }
  }, [readOnly, value.nodes.length, onChange]);

  useEffect(() => {
    documentTemplateService
      .getWorkflowAssigneeLookups()
      .then((res) => {
        setUsers(res?.users ?? []);
        setRoles(res?.roles ?? []);
        setOus(res?.organizationUnits ?? []);
      })
      .catch(() => {
        // Bỏ qua lỗi lookup để tránh làm gián đoạn giao diện thiết kế quy trình
      });
  }, []);

  const positionedNodes = useMemo(
    () => computeAutoLayout(value.nodes, value.edges, false),
    [value.nodes, value.edges]
  );

  const visualHints = useMemo(
    () => validateWorkflowVisualHints(positionedNodes, value.edges),
    [positionedNodes, value.edges]
  );

  const handleOpenEditNode = useCallback((node: WorkflowNode) => {
    setEditingNode(node);
    setNodeModalOpen(true);
  }, []);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      onChange({
        nodes: value.nodes.filter((n) => n.id !== nodeId),
        edges: value.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      });
    },
    [onChange, value.edges, value.nodes]
  );

  const handleOpenEditEdge = useCallback((edge: WorkflowEdge) => {
    setEditingEdge(edge);
    setEdgeModalOpen(true);
  }, []);

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      onChange({
        ...value,
        edges: value.edges.filter((e) => e.id !== edgeId),
      });
    },
    [onChange, value]
  );

  const buildFlowNodes = useCallback(
    (sourceNodes: WorkflowNode[]): WorkflowFlowNode[] =>
      sourceNodes.map((n) => ({
        id: n.id,
        type: 'workflowNode',
        position: n.position ?? { x: 60, y: 200 },
        data: {
          workflowNode: n,
          hints: visualHints[n.id],
          readOnly,
          onEdit: handleOpenEditNode,
          onDelete: handleDeleteNode,
        },
      })),
    [handleDeleteNode, handleOpenEditNode, readOnly, visualHints]
  );

  const [rfNodes, setRfNodes, handleNodesChange] = useNodesState<WorkflowFlowNode>(
    buildFlowNodes(positionedNodes)
  );

  useEffect(() => {
    setRfNodes(buildFlowNodes(positionedNodes));
  }, [positionedNodes, buildFlowNodes, setRfNodes]);

  const buildFlowEdges = useCallback(
    (sourceEdges: WorkflowEdge[]): WorkflowFlowEdge[] =>
      sourceEdges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'workflowEdge',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: e.isDefault ? '#d97706' : '#64748b',
        },
        data: {
          workflowEdge: e,
          readOnly,
          onEdit: handleOpenEditEdge,
          onDelete: handleDeleteEdge,
        },
      })),
    [handleDeleteEdge, handleOpenEditEdge, readOnly]
  );

  const [rfEdges, setRfEdges, handleEdgesChange] = useEdgesState<WorkflowFlowEdge>(
    buildFlowEdges(value.edges)
  );

  useEffect(() => {
    setRfEdges(buildFlowEdges(value.edges));
  }, [value.edges, buildFlowEdges, setRfEdges]);

  const handleNodeDragStop: OnNodeDrag<WorkflowFlowNode> = useCallback(
    (_event, draggedNode) => {
      if (readOnly) return;
      const nextPos = {
        x: Math.round(draggedNode.position.x),
        y: Math.round(draggedNode.position.y),
      };
      const nextNodes = positionedNodes.map((n) =>
        n.id === draggedNode.id ? { ...n, position: nextPos } : n
      );
      onChange({ ...value, nodes: nextNodes });
    },
    [onChange, positionedNodes, readOnly, value]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (readOnly || !connection.source || !connection.target) return;
      if (connection.source === connection.target) return;

      const sourceNode = value.nodes.find((n) => n.id === connection.source);
      const newEdge: WorkflowEdge = {
        id: `edge_${Date.now()}`,
        source: connection.source,
        target: connection.target,
      };

      if (sourceNode?.type === WorkflowNodeType.Condition) {
        setEditingEdge(newEdge);
        setEdgeModalOpen(true);
        return;
      }

      const duplicate = value.edges.some(
        (e) => e.source === connection.source && e.target === connection.target
      );
      if (duplicate) return;

      onChange({ ...value, edges: [...value.edges, newEdge] });
    },
    [onChange, readOnly, value]
  );

  const handleAutoLayout = () => {
    const laidOut = computeAutoLayout(value.nodes, value.edges, true);
    onChange({ ...value, nodes: laidOut });
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 300 });
    }, 50);
  };

  const handleQuickAddNode = (type: WorkflowNodeType) => {
    const labelMap: Partial<Record<WorkflowNodeType, string>> = {
      [WorkflowNodeType.Approval]: 'Bước phê duyệt',
      [WorkflowNodeType.Condition]: 'Kiểm tra điều kiện',
      [WorkflowNodeType.ParallelSplit]: 'Chia nhánh song song',
      [WorkflowNodeType.ParallelJoin]: 'Gộp nhánh song song',
    };

    const draftNode: WorkflowNode = {
      id: `node_${Date.now()}`,
      type,
      label: labelMap[type] || '',
      position: getNextNodePosition(positionedNodes),
      ...(type === WorkflowNodeType.Approval
        ? {
            approvalMode: ApprovalMode.Any,
            assigneeConfig: { type: AssigneeType.CreatorOuRole },
          }
        : {}),
    };
    setEditingNode(draftNode);
    setNodeModalOpen(true);
  };

  const handleInitQuickFlow = () => {
    onChange({
      nodes: [
        { id: 'start', type: WorkflowNodeType.Start, label: L('NodeStart'), position: { x: 60, y: 200 } },
        {
          id: 'step_1',
          type: WorkflowNodeType.Approval,
          label: L('NodeApproval'),
          approvalMode: ApprovalMode.Any,
          assigneeConfig: { type: AssigneeType.CreatorOuRole, roleName: 'DepartmentManager' },
          position: { x: 340, y: 200 },
        },
        { id: 'end', type: WorkflowNodeType.End, label: L('NodeEnd'), position: { x: 640, y: 200 } },
      ],
      edges: [
        { id: 'e_1', source: 'start', target: 'step_1' },
        { id: 'e_2', source: 'step_1', target: 'end' },
      ],
    });
    setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 50);
  };

  const handleSaveNode = (node: WorkflowNode) => {
    const exists = value.nodes.some((n) => n.id === node.id);
    const nodeWithPos: WorkflowNode = hasValidPosition(node)
      ? node
      : { ...node, position: getNextNodePosition(positionedNodes) };

    let nextNodes: WorkflowNode[];
    if (exists) {
      nextNodes = value.nodes.map((n) => (n.id === node.id ? nodeWithPos : n));
    } else {
      const endIndex = value.nodes.findIndex((n) => n.type === WorkflowNodeType.End);
      if (endIndex >= 0) {
        nextNodes = [...value.nodes];
        nextNodes.splice(endIndex, 0, nodeWithPos);
      } else {
        nextNodes = [...value.nodes, nodeWithPos];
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

  const handleDropEdge = (targetIndex: number) => {
    if (
      draggedEdgeIndex === null ||
      draggedEdgeIndex === targetIndex ||
      !value.edges[targetIndex]
    ) {
      setDraggedEdgeIndex(null);
      setDragOverEdgeIndex(null);
      return;
    }

    const updated = [...value.edges];
    const [moved] = updated.splice(draggedEdgeIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onChange({ ...value, edges: updated });
    setDraggedEdgeIndex(null);
    setDragOverEdgeIndex(null);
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
      {/* Thanh công cụ trên cùng */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
        <Space wrap size="small">
          {!readOnly && viewMode === 'canvas' && (
            <>
              <Button
                size="small"
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleQuickAddNode(WorkflowNodeType.Approval)}
              >
                Bước duyệt
              </Button>
              <Button
                size="small"
                icon={<BranchesOutlined />}
                onClick={() => handleQuickAddNode(WorkflowNodeType.Condition)}
              >
                Điều kiện
              </Button>
              <Tooltip title="Chia thành nhiều nhánh duyệt song song">
                <Button
                  size="small"
                  icon={<ForkOutlined />}
                  onClick={() => handleQuickAddNode(WorkflowNodeType.ParallelSplit)}
                >
                  Chia song song
                </Button>
              </Tooltip>
              <Tooltip title="Gộp các nhánh song song lại">
                <Button
                  size="small"
                  icon={<MergeCellsOutlined />}
                  onClick={() => handleQuickAddNode(WorkflowNodeType.ParallelJoin)}
                >
                  Gộp song song
                </Button>
              </Tooltip>
              <Button size="small" icon={<ApartmentOutlined />} onClick={handleAutoLayout}>
                Tự động sắp xếp
              </Button>
            </>
          )}
          {viewMode === 'list' && value.nodes.length > 0 && (
            <Popover
              trigger="hover"
              placement="bottomLeft"
              overlayClassName="max-w-[90vw]"
              title={L('WorkflowPreviewTitle')}
              content={
                <div className="max-h-[70vh] max-w-[760px] overflow-auto rounded-md bg-slate-50/70 p-2">
                  <WorkflowFlowPreview workflow={value} bare />
                </div>
              }
            >
              <Button size="small" icon={<EyeOutlined />}>
                {L('WorkflowPreviewTitle')}
              </Button>
            </Popover>
          )}
          {readOnly && (
            <Text type="secondary" className="text-xs">
              <EyeOutlined className="mr-1" />
              Chế độ chỉ xem — bạn có thể kéo vùng nhìn và phóng to/thu nhỏ sơ đồ.
            </Text>
          )}
        </Space>

        <Segmented
          size="small"
          value={viewMode}
          onChange={(val) => setViewMode(val as 'canvas' | 'list')}
          options={[
            { label: 'Sơ đồ kéo-thả', value: 'canvas', icon: <AppstoreOutlined /> },
            { label: 'Danh sách', value: 'list', icon: <UnorderedListOutlined /> },
          ]}
        />
      </div>

      {!readOnly && value.edges.length === 0 && value.nodes.length <= 2 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 p-3">
          <Text className="text-xs sm:text-sm">
            {L('QuickInitFlow')} — hoặc kéo nối từ chấm tròn bên phải bước <strong>Bắt đầu</strong> sang các bước mới.
          </Text>
          <Button type="primary" size="small" icon={<ThunderboltOutlined />} onClick={handleInitQuickFlow}>
            {L('QuickInitFlow')}
          </Button>
        </div>
      )}

      {viewMode === 'canvas' ? (
        <div>
          <div className="h-[520px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onNodeDragStop={handleNodeDragStop}
              onConnect={handleConnect}
              onNodeDoubleClick={(_, node) => {
                if (!readOnly) {
                  handleOpenEditNode(node.data.workflowNode);
                }
              }}
              nodesDraggable={!readOnly}
              nodesConnectable={!readOnly}
              elementsSelectable
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.35}
              maxZoom={1.6}
            >
              <Background gap={18} size={1} color="#cbd5e1" />
              <Controls showInteractive={false} />
              <MiniMap
                pannable
                zoomable
                nodeStrokeWidth={2}
                className="!rounded-lg !border !border-slate-200"
              />
            </ReactFlow>
          </div>
          {!readOnly && (
            <Text type="secondary" className="mt-2 block text-xs">
              Mẹo: Kéo thả các bước để sắp xếp vị trí • Kéo từ chấm tròn bên phải bước này sang chấm tròn bên trái bước khác để nối luồng • Click vào đường nối để chọn, sau đó nhấn ✏️ sửa hoặc 🗑️ xóa.
            </Text>
          )}
        </div>
      ) : (
        <>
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
                    <div className="py-6 text-center text-xs text-slate-400">
                      {L('NoStepsYet') || 'Chưa có bước nào'}
                    </div>
                  ) : (
                    value.nodes.map((node, idx) => {
                      const meta = WorkflowNodeTypeKey[node.type] || {
                        key: node.type,
                        color: 'default',
                      };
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
                              <Tag
                                color={meta.color}
                                className="!mr-0 !px-1.5 !py-0 text-[10px] leading-4 font-semibold"
                              >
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
                                  {node.assigneeConfig.roleName
                                    ? ` (${node.assigneeConfig.roleName})`
                                    : ''}
                                </span>
                              ) : (
                                <span className="font-mono text-[11px] text-slate-400">
                                  ID: {node.id}
                                </span>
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
                                onClick={() => handleOpenEditNode(node)}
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
                    value.edges.map((edge, idx) => {
                      const condText = formatConditionText(edge);
                      const canDrag = !readOnly;
                      return (
                        <div
                          key={edge.id}
                          draggable={canDrag}
                          onDragStart={() => canDrag && setDraggedEdgeIndex(idx)}
                          onDragOver={(e) => {
                            if (!canDrag) return;
                            e.preventDefault();
                            if (dragOverEdgeIndex !== idx) setDragOverEdgeIndex(idx);
                          }}
                          onDrop={() => canDrag && handleDropEdge(idx)}
                          onDragEnd={() => {
                            setDraggedEdgeIndex(null);
                            setDragOverEdgeIndex(null);
                          }}
                          className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 transition-colors hover:border-sky-300 ${
                            draggedEdgeIndex === idx ? 'opacity-40' : ''
                          } ${
                            dragOverEdgeIndex === idx && draggedEdgeIndex !== idx
                              ? 'border-t-2 border-sky-500 bg-sky-50/50'
                              : ''
                          } ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'bg-slate-50/60'}`}
                        >
                          {canDrag && (
                            <HolderOutlined className="text-slate-400 hover:text-slate-600 shrink-0 text-sm" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1 text-xs">
                              <Tag className="!mr-0 !px-1.5 !py-0 text-[10px]">
                                {getNodeName(edge.source)}
                              </Tag>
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
                            {condText && (
                              <div className="mt-0.5 text-xs text-slate-500 truncate">
                                {edge.condition ? `Điều kiện: ${condText}` : `Nhãn: ${condText}`}
                              </div>
                            )}
                          </div>

                          {!readOnly && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <Button
                                size="small"
                                type="text"
                                className="!h-7 !w-7 !p-0 text-slate-500 hover:!text-sky-600"
                                icon={<EditOutlined className="text-xs" />}
                                onClick={() => handleOpenEditEdge(edge)}
                              />
                              <Button
                                size="small"
                                type="text"
                                danger
                                className="!h-7 !w-7 !p-0 text-slate-400 hover:!text-rose-600"
                                icon={<DeleteOutlined className="text-xs" />}
                                onClick={() => handleDeleteEdge(edge.id)}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            </Col>
          </Row>
        </>
      )}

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
        edges={value.edges}
        formFields={formFields}
        onCancel={() => setEdgeModalOpen(false)}
        onSave={handleSaveEdge}
      />
    </div>
  );
};

export const WorkflowDesigner: React.FC<WorkflowDesignerProps> = (props) => (
  <ReactFlowProvider>
    <WorkflowDesignerInner {...props} />
  </ReactFlowProvider>
);

export default WorkflowDesigner;
