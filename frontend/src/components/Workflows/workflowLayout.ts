import { WorkflowNodeType } from '@/lib/enum';
import { formatVietnameseNumber } from '@/lib/formatUtility';
import type { ConditionAstNode, WorkflowEdge, WorkflowNode } from '@/services/documentTemplateService';

const HORIZONTAL_GAP = 290;
const VERTICAL_GAP = 135;
const START_X = 60;
const CENTER_Y = 220;

export function hasValidPosition(node: WorkflowNode): boolean {
  return (
    typeof node.position?.x === 'number' &&
    Number.isFinite(node.position.x) &&
    typeof node.position?.y === 'number' &&
    Number.isFinite(node.position.y)
  );
}

/**
 * Sắp xếp vị trí các node theo tầng từ trái sang phải.
 * Khi forceAll = false, chỉ điền tọa độ cho những node chưa có position.
 */
export function computeAutoLayout(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  forceAll = false
): WorkflowNode[] {
  if (nodes.length === 0) return nodes;

  const startNode = nodes.find((n) => n.type === WorkflowNodeType.Start) || nodes[0];
  const visited = new Set<string>([startNode.id]);
  const layers: WorkflowNode[][] = [[startNode]];

  let currentLayer = [startNode];
  let safety = 0;

  while (currentLayer.length > 0 && safety < 30) {
    safety++;
    const nextIds = new Set<string>();
    for (const node of currentLayer) {
      for (const edge of edges) {
        if (edge.source === node.id && !visited.has(edge.target)) {
          nextIds.add(edge.target);
        }
      }
    }

    if (nextIds.size === 0) break;

    const nextNodes: WorkflowNode[] = [];
    for (const id of nextIds) {
      visited.add(id);
      const found = nodes.find((n) => n.id === id);
      if (found) nextNodes.push(found);
    }

    if (nextNodes.length > 0) {
      layers.push(nextNodes);
    }
    currentLayer = nextNodes;
  }

  const orphans = nodes.filter((n) => !visited.has(n.id));
  if (orphans.length > 0) {
    layers.push(orphans);
  }

  const computedPositions = new Map<string, { x: number; y: number }>();
  layers.forEach((layerNodes, layerIdx) => {
    const x = START_X + layerIdx * HORIZONTAL_GAP;
    const total = layerNodes.length;
    layerNodes.forEach((node, idxInLayer) => {
      const y = CENTER_Y + (idxInLayer - (total - 1) / 2) * VERTICAL_GAP;
      computedPositions.set(node.id, { x: Math.round(x), y: Math.round(y) });
    });
  });

  return nodes.map((node) => {
    if (!forceAll && hasValidPosition(node)) {
      return node;
    }
    return {
      ...node,
      position: computedPositions.get(node.id) ?? { x: START_X, y: CENTER_Y },
    };
  });
}

export function getNextNodePosition(nodes: WorkflowNode[]): { x: number; y: number } {
  const positioned = nodes.filter(hasValidPosition);
  if (positioned.length === 0) {
    return { x: START_X + HORIZONTAL_GAP, y: CENTER_Y };
  }
  const nonEnd = positioned.filter((n) => n.type !== WorkflowNodeType.End);
  const base = nonEnd.length > 0 ? nonEnd : positioned;
  const maxX = Math.max(...base.map((n) => n.position!.x));
  const avgY = base.reduce((sum, n) => sum + n.position!.y, 0) / base.length;
  return { x: Math.round(maxX + 240), y: Math.round(avgY + 40) };
}

export function validateWorkflowVisualHints(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): Record<string, string[]> {
  const hints: Record<string, string[]> = {};

  for (const node of nodes) {
    const nodeHints: string[] = [];
    const incomingCount = edges.filter((e) => e.target === node.id).length;
    const outgoingEdges = edges.filter((e) => e.source === node.id);

    if (node.type !== WorkflowNodeType.Start && incomingCount === 0) {
      nodeHints.push('Chưa có đường vào bước này');
    }

    if (node.type !== WorkflowNodeType.End && outgoingEdges.length === 0) {
      nodeHints.push('Chưa nối tới bước tiếp theo');
    }

    if (node.type === WorkflowNodeType.Condition && outgoingEdges.length > 0) {
      const defaultCount = outgoingEdges.filter((e) => e.isDefault).length;
      if (defaultCount > 1) {
        nodeHints.push('Có nhiều hơn 1 nhánh Mặc định');
      } else if (defaultCount === 0) {
        nodeHints.push('Nên chọn 1 nhánh Mặc định');
      }
    }

    if (nodeHints.length > 0) {
      hints[node.id] = nodeHints;
    }
  }

  return hints;
}

function formatConditionAst(node: ConditionAstNode): string {
  const op = (node.op || '').toLowerCase();
  if ((op === 'and' || op === 'or') && Array.isArray(node.children) && node.children.length > 0) {
    const joiner = op === 'and' ? ' VÀ ' : ' HOẶC ';
    return node.children.map((child) => formatConditionAst(child)).filter(Boolean).join(joiner);
  }
  if (op === 'not' && node.children?.[0]) {
    return `KHÔNG (${formatConditionAst(node.children[0])})`;
  }
  const rawVal = node.right?.const;
  const formattedVal =
    typeof rawVal === 'number' ||
    (!Number.isNaN(Number(rawVal)) && rawVal !== '' && rawVal !== null && rawVal !== undefined)
      ? formatVietnameseNumber(rawVal as number | string)
      : String(rawVal ?? '');
  return `${node.left?.field ?? ''} ${node.op ?? ''} ${formattedVal}`.trim();
}

export function formatConditionText(edge: WorkflowEdge): string {
  if (edge.condition) {
    return formatConditionAst(edge.condition);
  }
  return edge.label?.trim() || '';
}
