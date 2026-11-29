import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { Button, Tag } from 'antd';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { formatConditionText } from '@/components/Workflows/workflowLayout';
import type { WorkflowEdge } from '@/services/documentTemplateService';

export interface WorkflowCanvasEdgeData extends Record<string, unknown> {
  workflowEdge: WorkflowEdge;
  readOnly?: boolean;
  onEdit?: (edge: WorkflowEdge) => void;
  onDelete?: (edgeId: string) => void;
}

export type WorkflowFlowEdge = Edge<WorkflowCanvasEdgeData, 'workflowEdge'>;

export const WorkflowCanvasEdge: React.FC<EdgeProps<WorkflowFlowEdge>> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  selected,
  data,
}) => {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const wfEdge = data?.workflowEdge;
  const conditionText = wfEdge ? formatConditionText(wfEdge) : '';
  const isDefault = !!wfEdge?.isDefault;
  const hasBadge = isDefault || conditionText.length > 0;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={20}
        style={{
          ...style,
          strokeWidth: selected ? 2.5 : 1.8,
          stroke: selected ? '#0284c7' : isDefault ? '#d97706' : '#64748b',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan flex items-center gap-1"
        >
          {hasBadge && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (!data?.readOnly && wfEdge && data?.onEdit) {
                  data.onEdit(wfEdge);
                }
              }}
              className={`flex items-center gap-1 rounded-full border bg-white px-2 py-0.5 text-[11px] shadow-xs ${
                !data?.readOnly ? 'cursor-pointer hover:border-sky-400' : ''
              } ${selected ? 'border-sky-500 ring-1 ring-sky-300' : 'border-slate-200'}`}
            >
              {isDefault && (
                <Tag color="orange" className="!m-0 !px-1.5 !py-0 text-[10px] leading-4">
                  Mặc định
                </Tag>
              )}
              {conditionText && (
                <span className="max-w-[180px] truncate font-medium text-slate-700">
                  {conditionText}
                </span>
              )}
            </div>
          )}

          {!data?.readOnly && selected && wfEdge && (
            <div className="flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-1 py-0.5 shadow-sm">
              {data.onEdit && (
                <Button
                  size="small"
                  type="text"
                  className="!h-5 !w-5 !p-0 text-slate-500 hover:!text-sky-600"
                  icon={<EditOutlined className="text-[11px]" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    data.onEdit?.(wfEdge);
                  }}
                />
              )}
              {data.onDelete && (
                <Button
                  size="small"
                  type="text"
                  danger
                  className="!h-5 !w-5 !p-0 text-slate-400 hover:!text-rose-600"
                  icon={<DeleteOutlined className="text-[11px]" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    data.onDelete?.(wfEdge.id);
                  }}
                />
              )}
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

export default WorkflowCanvasEdge;
