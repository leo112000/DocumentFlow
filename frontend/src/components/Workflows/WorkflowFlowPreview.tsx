import React, { useMemo } from 'react';
import { Card, Tag, Typography } from 'antd';
import { ArrowDownOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { AssigneeTypeKey, WorkflowNodeType, WorkflowNodeTypeKey } from '@/lib/enum';
import { formatVietnameseNumber } from '@/lib/formatUtility';
import type { WorkflowDefinitionModel, WorkflowNode } from '@/services/documentTemplateService';

const { Text } = Typography;

interface WorkflowFlowPreviewProps {
  workflow: WorkflowDefinitionModel;
}

export const WorkflowFlowPreview: React.FC<WorkflowFlowPreviewProps> = ({ workflow }) => {
  const layers = useMemo(() => {
    if (workflow.nodes.length === 0) return [];

    const startNode = workflow.nodes.find((n) => n.type === WorkflowNodeType.Start) || workflow.nodes[0];
    const visited = new Set<string>([startNode.id]);
    const result: WorkflowNode[][] = [[startNode]];

    let currentLayer = [startNode];
    let safety = 0;

    while (currentLayer.length > 0 && safety < 20) {
      safety++;
      const nextIds = new Set<string>();
      for (const node of currentLayer) {
        for (const edge of workflow.edges) {
          if (edge.source === node.id && !visited.has(edge.target)) {
            nextIds.add(edge.target);
          }
        }
      }

      if (nextIds.size === 0) break;

      const nextNodes: WorkflowNode[] = [];
      for (const id of nextIds) {
        visited.add(id);
        const found = workflow.nodes.find((n) => n.id === id);
        if (found) nextNodes.push(found);
      }

      if (nextNodes.length > 0) {
        result.push(nextNodes);
      }
      currentLayer = nextNodes;
    }

    const orphans = workflow.nodes.filter((n) => !visited.has(n.id));
    if (orphans.length > 0) {
      result.push(orphans);
    }

    return result;
  }, [workflow]);

  if (workflow.nodes.length === 0) {
    return null;
  }

  return (
    <Card title={L('WorkflowPreviewTitle')} size="small" className="mb-4 bg-slate-50/70">
      <div className="flex flex-col items-center gap-2 py-2">
        {layers.map((layerNodes, layerIdx) => (
          <React.Fragment key={layerIdx}>
            {layerIdx > 0 && <ArrowDownOutlined className="text-base text-slate-400" />}
            <div className="flex flex-wrap justify-center gap-3">
              {layerNodes.map((node) => {
                const meta = WorkflowNodeTypeKey[node.type] || { key: node.type, color: 'default' };
                const incomingLabels = workflow.edges
                  .filter((e) => e.target === node.id && (e.label || e.condition))
                  .map((e) =>
                    e.label
                      ? e.label
                      : `${e.condition?.left?.field} ${e.condition?.op} ${
                          typeof e.condition?.right?.const === 'number' ||
                          (!Number.isNaN(Number(e.condition?.right?.const)) &&
                            e.condition?.right?.const !== '' &&
                            e.condition?.right?.const !== null &&
                            e.condition?.right?.const !== undefined)
                            ? formatVietnameseNumber(e.condition?.right?.const as any)
                            : String(e.condition?.right?.const ?? '')
                        }`
                  );

                return (
                  <div
                    key={node.id}
                    className="flex min-w-[200px] max-w-[280px] flex-col items-center rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm"
                  >
                    {incomingLabels.length > 0 && (
                      <div className="mb-1 flex flex-wrap justify-center gap-1">
                        {incomingLabels.map((lbl, idx) => (
                          <Tag key={idx} color="amber" className="!m-0 text-[11px]">
                            {lbl}
                          </Tag>
                        ))}
                      </div>
                    )}
                    <Tag color={meta.color} className="!m-0 mb-1">
                      {L(meta.key)}
                    </Tag>
                    <div className="text-center text-sm font-semibold text-slate-800">
                      {node.label || node.id}
                    </div>
                    {node.type === WorkflowNodeType.Approval && node.assigneeConfig && (
                      <Text type="secondary" className="mt-0.5 text-center text-[11px]">
                        {L(AssigneeTypeKey[node.assigneeConfig.type])}
                        {node.assigneeConfig.roleName ? `: ${node.assigneeConfig.roleName}` : ''}
                      </Text>
                    )}
                  </div>
                );
              })}
            </div>
          </React.Fragment>
        ))}
      </div>
    </Card>
  );
};

export default WorkflowFlowPreview;
