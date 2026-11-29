import React from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Button, Tag, Tooltip } from 'antd';
import {
  BranchesOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FlagOutlined,
  ForkOutlined,
  MergeCellsOutlined,
  PlayCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { AssigneeTypeKey, WorkflowNodeType, WorkflowNodeTypeKey } from '@/lib/enum';
import type { WorkflowNode } from '@/services/documentTemplateService';

export interface WorkflowCanvasNodeData extends Record<string, unknown> {
  workflowNode: WorkflowNode;
  hints?: string[];
  readOnly?: boolean;
  onEdit?: (node: WorkflowNode) => void;
  onDelete?: (nodeId: string) => void;
}

export type WorkflowFlowNode = Node<WorkflowCanvasNodeData, 'workflowNode'>;

const NODE_STYLES: Record<
  WorkflowNodeType,
  { border: string; bg: string; icon: React.ReactNode }
> = {
  [WorkflowNodeType.Start]: {
    border: 'border-emerald-300',
    bg: 'bg-emerald-50/80',
    icon: <PlayCircleOutlined className="text-emerald-600" />,
  },
  [WorkflowNodeType.Approval]: {
    border: 'border-sky-300',
    bg: 'bg-white',
    icon: <CheckCircleOutlined className="text-sky-600" />,
  },
  [WorkflowNodeType.Condition]: {
    border: 'border-amber-300',
    bg: 'bg-amber-50/70',
    icon: <BranchesOutlined className="text-amber-600" />,
  },
  [WorkflowNodeType.ParallelSplit]: {
    border: 'border-violet-300',
    bg: 'bg-violet-50/70',
    icon: <ForkOutlined className="text-violet-600" />,
  },
  [WorkflowNodeType.ParallelJoin]: {
    border: 'border-indigo-300',
    bg: 'bg-indigo-50/70',
    icon: <MergeCellsOutlined className="text-indigo-600" />,
  },
  [WorkflowNodeType.End]: {
    border: 'border-slate-300',
    bg: 'bg-slate-100/90',
    icon: <FlagOutlined className="text-slate-600" />,
  },
};

export const WorkflowCanvasNode: React.FC<NodeProps<WorkflowFlowNode>> = ({ data, selected }) => {
  const { workflowNode, hints, readOnly, onEdit, onDelete } = data;
  const meta = WorkflowNodeTypeKey[workflowNode.type] || {
    key: workflowNode.type,
    color: 'default',
  };
  const style = NODE_STYLES[workflowNode.type] || NODE_STYLES[WorkflowNodeType.Approval];
  const isFixedEdge =
    workflowNode.type === WorkflowNodeType.Start || workflowNode.type === WorkflowNodeType.End;
  const hasHints = hints && hints.length > 0;

  return (
    <div
      className={`min-w-[210px] max-w-[260px] rounded-xl border-2 px-3 py-2.5 shadow-sm transition-all ${
        hasHints ? 'border-amber-400' : style.border
      } ${style.bg} ${selected ? 'ring-2 ring-sky-400 ring-offset-1' : ''}`}
    >
      {workflowNode.type !== WorkflowNodeType.Start && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-white !bg-sky-500"
        />
      )}

      <div className="flex items-start justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm shrink-0">{style.icon}</span>
          <Tag color={meta.color} className="!m-0 !px-1.5 !py-0 text-[10px] leading-4 font-semibold">
            {L(meta.key)}
          </Tag>
        </div>

        <div className="nodrag flex items-center gap-0.5 shrink-0">
          {hasHints && (
            <Tooltip title={hints.join(' • ')}>
              <WarningOutlined className="text-amber-500 text-xs mr-1" />
            </Tooltip>
          )}
          {!readOnly && onEdit && (
            <Button
              size="small"
              type="text"
              className="!h-6 !w-6 !p-0 text-slate-500 hover:!text-sky-600"
              icon={<EditOutlined className="text-xs" />}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(workflowNode);
              }}
            />
          )}
          {!readOnly && !isFixedEdge && onDelete && (
            <Button
              size="small"
              type="text"
              danger
              className="!h-6 !w-6 !p-0 text-slate-400 hover:!text-rose-600"
              icon={<DeleteOutlined className="text-xs" />}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(workflowNode.id);
              }}
            />
          )}
        </div>
      </div>

      <div className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug break-words">
        {workflowNode.label || workflowNode.id}
      </div>

      {workflowNode.type === WorkflowNodeType.Approval && workflowNode.assigneeConfig && (
        <div className="mt-1 text-[11px] text-slate-500 truncate">
          {L(AssigneeTypeKey[workflowNode.assigneeConfig.type])}
          {workflowNode.assigneeConfig.roleName ? `: ${workflowNode.assigneeConfig.roleName}` : ''}
        </div>
      )}

      {hasHints && (
        <div className="mt-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
          {hints[0]}
        </div>
      )}

      {workflowNode.type !== WorkflowNodeType.End && (
        <Handle
          type="source"
          position={Position.Right}
          className="!h-3 !w-3 !border-2 !border-white !bg-sky-500"
        />
      )}
    </div>
  );
};

export default WorkflowCanvasNode;
