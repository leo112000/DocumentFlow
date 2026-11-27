using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Abp.UI;

namespace DocumentFlow.Workflows.Engine;

public class TokenRuntimeState
{
    public Guid TokenId { get; set; }
    public string NodeId { get; set; }
    public Guid? ParentTokenId { get; set; }
    public string SplitNodeId { get; set; }
    public ExecutionTokenStatus Status { get; set; }
}

public class StepTaskInstruction
{
    public string NodeId { get; set; }
    public string StepName { get; set; }
    public ApprovalMode ApprovalMode { get; set; }
    public AssigneeConfig AssigneeConfig { get; set; }
    public Guid? ParentTokenId { get; set; }
    public string SplitNodeId { get; set; }
}

public class WorkflowAdvanceResult
{
    public List<StepTaskInstruction> NewTasks { get; } = new List<StepTaskInstruction>();
    public List<Guid> CompletedTokenIds { get; } = new List<Guid>();
    public bool IsWorkflowCompleted { get; set; }
}

/// <summary>
/// Pure domain Workflow Engine: tính toán bước tiếp theo dựa trên đồ thị quy trình và dữ liệu hồ sơ.
/// KHÔNG phụ thuộc EF Core, DbContext hay IRepository.
/// </summary>
public class WorkflowEngine
{
    public WorkflowAdvanceResult Start(WorkflowDefinitionModel definition, IDictionary<string, object> formData)
    {
        var startNode = definition.Nodes.FirstOrDefault(n => n.Type == WorkflowNodeTypes.Start)
            ?? throw new UserFriendlyException("Không tìm thấy điểm bắt đầu (Start) trong quy trình.");

        var result = new WorkflowAdvanceResult();
        var firstEdge = definition.Edges.FirstOrDefault(e => e.Source == startNode.Id)
            ?? throw new UserFriendlyException("Node Start chưa được kết nối tới bước tiếp theo.");

        Traverse(definition, firstEdge.Target, formData, parentTokenId: null, splitNodeId: null, activeTokens: null, result);
        return result;
    }

    public WorkflowAdvanceResult AdvanceAfterApproval(
        WorkflowDefinitionModel definition,
        IDictionary<string, object> formData,
        TokenRuntimeState currentToken,
        IReadOnlyCollection<TokenRuntimeState> allInstanceTokens)
    {
        var result = new WorkflowAdvanceResult();
        result.CompletedTokenIds.Add(currentToken.TokenId);

        var outgoing = definition.Edges.FirstOrDefault(e => e.Source == currentToken.NodeId);
        if (outgoing == null)
        {
            return result;
        }

        var updatedTokens = allInstanceTokens
            .Select(t => t.TokenId == currentToken.TokenId
                ? new TokenRuntimeState
                {
                    TokenId = t.TokenId,
                    NodeId = t.NodeId,
                    ParentTokenId = t.ParentTokenId,
                    SplitNodeId = t.SplitNodeId,
                    Status = ExecutionTokenStatus.Completed
                }
                : t)
            .ToList();

        Traverse(
            definition,
            outgoing.Target,
            formData,
            currentToken.ParentTokenId,
            currentToken.SplitNodeId,
            updatedTokens,
            result);

        return result;
    }

    private void Traverse(
        WorkflowDefinitionModel def,
        string nodeId,
        IDictionary<string, object> formData,
        Guid? parentTokenId,
        string splitNodeId,
        IReadOnlyCollection<TokenRuntimeState> activeTokens,
        WorkflowAdvanceResult result)
    {
        var node = def.Nodes.FirstOrDefault(n => n.Id == nodeId)
            ?? throw new UserFriendlyException($"Không tìm thấy node '{nodeId}' trong quy trình.");

        switch (node.Type)
        {
            case WorkflowNodeTypes.Approval:
                result.NewTasks.Add(new StepTaskInstruction
                {
                    NodeId = node.Id,
                    StepName = node.Label,
                    ApprovalMode = node.ApprovalMode,
                    AssigneeConfig = node.AssigneeConfig,
                    ParentTokenId = parentTokenId,
                    SplitNodeId = splitNodeId
                });
                break;

            case WorkflowNodeTypes.Condition:
                var outgoingEdges = def.Edges.Where(e => e.Source == node.Id).ToList();
                WorkflowEdge matchedEdge = null;

                foreach (var edge in outgoingEdges.Where(e => !e.IsDefault))
                {
                    if (edge.Condition is JsonElement condElem &&
                        condElem.ValueKind == JsonValueKind.Object &&
                        ConditionEvaluator.Evaluate(condElem, formData))
                    {
                        matchedEdge = edge;
                        break;
                    }
                }

                matchedEdge ??= outgoingEdges.FirstOrDefault(e => e.IsDefault);
                if (matchedEdge == null)
                {
                    throw new UserFriendlyException($"Không có nhánh điều kiện nào thỏa mãn tại '{node.Label ?? node.Id}'.");
                }

                Traverse(def, matchedEdge.Target, formData, parentTokenId, splitNodeId, activeTokens, result);
                break;

            case WorkflowNodeTypes.ParallelSplit:
                var branchEdges = def.Edges.Where(e => e.Source == node.Id).ToList();
                foreach (var branch in branchEdges)
                {
                    Traverse(def, branch.Target, formData, parentTokenId, node.Id, activeTokens, result);
                }
                break;

            case WorkflowNodeTypes.ParallelJoin:
                if (activeTokens != null && !string.IsNullOrEmpty(splitNodeId))
                {
                    var siblingsDone = activeTokens
                        .Where(t => t.SplitNodeId == splitNodeId)
                        .All(t => t.Status == ExecutionTokenStatus.Completed || result.CompletedTokenIds.Contains(t.TokenId));

                    if (!siblingsDone)
                    {
                        // Chờ các nhánh song song khác hoàn thành
                        return;
                    }
                }

                var nextAfterJoin = def.Edges.FirstOrDefault(e => e.Source == node.Id);
                if (nextAfterJoin != null)
                {
                    Traverse(def, nextAfterJoin.Target, formData, parentTokenId: null, splitNodeId: null, activeTokens, result);
                }
                break;

            case WorkflowNodeTypes.End:
                result.IsWorkflowCompleted = true;
                break;
        }
    }
}
