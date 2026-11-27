using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Abp.UI;

namespace DocumentFlow.Workflows.Engine;

/// <summary>
/// Pure domain validator kiểm tra tính hợp lệ của định nghĩa quy trình phê duyệt.
/// Ngăn chặn quy trình thiếu Start/End, có node cô lập, có chu trình hoặc cấu hình lỗi.
/// </summary>
public static class WorkflowDefinitionValidator
{
    public static WorkflowDefinitionModel ParseAndValidate(string workflowJson, bool requireAtLeastOneApproval = true)
    {
        if (string.IsNullOrWhiteSpace(workflowJson))
        {
            throw new UserFriendlyException("Định nghĩa quy trình không được để trống.");
        }

        WorkflowDefinitionModel model;
        try
        {
            model = JsonSerializer.Deserialize<WorkflowDefinitionModel>(workflowJson);
        }
        catch (JsonException)
        {
            throw new UserFriendlyException("Định nghĩa quy trình không phải JSON hợp lệ.");
        }

        if (model == null || model.Nodes == null || model.Edges == null)
        {
            throw new UserFriendlyException("Định nghĩa quy trình thiếu danh sách 'nodes' hoặc 'edges'.");
        }

        Validate(model, requireAtLeastOneApproval);
        return model;
    }

    public static void Validate(WorkflowDefinitionModel model, bool requireAtLeastOneApproval = true)
    {
        if (model.Nodes.Count == 0)
        {
            throw new UserFriendlyException("Quy trình phải có ít nhất một bước xử lý.");
        }

        var nodeMap = new Dictionary<string, WorkflowNode>(StringComparer.Ordinal);
        foreach (var node in model.Nodes)
        {
            if (string.IsNullOrWhiteSpace(node.Id))
            {
                throw new UserFriendlyException("Mỗi node trong quy trình phải có Id hợp lệ.");
            }

            if (!nodeMap.TryAdd(node.Id, node))
            {
                throw new UserFriendlyException($"Node Id '{node.Id}' bị trùng lặp trong quy trình.");
            }
        }

        var startNodes = model.Nodes.Where(n => n.Type == WorkflowNodeTypes.Start).ToList();
        if (startNodes.Count != 1)
        {
            throw new UserFriendlyException("Quy trình phải có đúng 1 điểm bắt đầu (Start).");
        }

        var endNodes = model.Nodes.Where(n => n.Type == WorkflowNodeTypes.End).ToList();
        if (endNodes.Count == 0)
        {
            throw new UserFriendlyException("Quy trình phải có ít nhất 1 điểm kết thúc (End).");
        }

        if (requireAtLeastOneApproval && !model.Nodes.Any(n => n.Type == WorkflowNodeTypes.Approval))
        {
            throw new UserFriendlyException("Quy trình phải có ít nhất 1 bước phê duyệt.");
        }

        // Validate edges & condition AST
        var adj = model.Nodes.ToDictionary(n => n.Id, _ => new List<WorkflowEdge>());
        foreach (var edge in model.Edges)
        {
            if (string.IsNullOrWhiteSpace(edge.Source) || !nodeMap.ContainsKey(edge.Source))
            {
                throw new UserFriendlyException($"Kết nối '{edge.Id}' trỏ từ node nguồn '{edge.Source}' không tồn tại.");
            }

            if (string.IsNullOrWhiteSpace(edge.Target) || !nodeMap.ContainsKey(edge.Target))
            {
                throw new UserFriendlyException($"Kết nối '{edge.Id}' trỏ tới node đích '{edge.Target}' không tồn tại.");
            }

            if (edge.Condition is JsonElement condElem &&
                condElem.ValueKind != JsonValueKind.Null &&
                condElem.ValueKind != JsonValueKind.Undefined)
            {
                ConditionEvaluator.ValidateAst(condElem);
            }

            adj[edge.Source].Add(edge);
        }

        // Validate từng loại node
        foreach (var node in model.Nodes)
        {
            var outgoing = adj[node.Id];
            switch (node.Type)
            {
                case WorkflowNodeTypes.Start:
                    if (outgoing.Count != 1)
                        throw new UserFriendlyException("Node Start phải có đúng 1 đường nối đi ra.");
                    break;

                case WorkflowNodeTypes.Approval:
                    if (string.IsNullOrWhiteSpace(node.Label))
                        throw new UserFriendlyException($"Bước phê duyệt '{node.Id}' chưa đặt tên bước.");
                    if (node.AssigneeConfig == null || string.IsNullOrWhiteSpace(node.AssigneeConfig.Type))
                        throw new UserFriendlyException($"Bước phê duyệt '{node.Label}' chưa cấu hình người xử lý.");
                    if (outgoing.Count != 1)
                        throw new UserFriendlyException($"Bước phê duyệt '{node.Label}' phải có đúng 1 đường nối đi tiếp.");
                    break;

                case WorkflowNodeTypes.Condition:
                    if (outgoing.Count < 2)
                        throw new UserFriendlyException($"Cổng rẽ nhánh '{node.Label ?? node.Id}' phải có ít nhất 2 nhánh đi ra.");
                    break;

                case WorkflowNodeTypes.ParallelSplit:
                    if (outgoing.Count < 2)
                        throw new UserFriendlyException($"Cổng tách song song '{node.Label ?? node.Id}' phải có ít nhất 2 nhánh đi ra.");
                    break;

                case WorkflowNodeTypes.ParallelJoin:
                    if (outgoing.Count != 1)
                        throw new UserFriendlyException($"Cổng gộp song song '{node.Label ?? node.Id}' phải có đúng 1 đường nối đi ra.");
                    break;

                case WorkflowNodeTypes.End:
                    if (outgoing.Count > 0)
                        throw new UserFriendlyException("Node End không được có đường nối đi ra.");
                    break;

                default:
                    throw new UserFriendlyException($"Loại node '{node.Type}' không hợp lệ.");
            }
        }

        // Kiểm tra reachability từ Start (không có node cô lập)
        var visited = new HashSet<string>();
        var queue = new Queue<string>();
        var startId = startNodes[0].Id;
        queue.Enqueue(startId);
        visited.Add(startId);

        while (queue.Count > 0)
        {
            var curr = queue.Dequeue();
            foreach (var e in adj[curr])
            {
                if (visited.Add(e.Target))
                {
                    queue.Enqueue(e.Target);
                }
            }
        }

        if (visited.Count != model.Nodes.Count)
        {
            throw new UserFriendlyException("Quy trình có bước bị cô lập, không thể đi tới từ điểm bắt đầu (Start).");
        }

        // Kiểm tra chu trình vô tận (Cycle detection bằng DFS 3 trạng thái)
        var state = new Dictionary<string, int>(); // 0 = chưa thăm, 1 = đang thăm, 2 = xong
        foreach (var node in model.Nodes)
        {
            if (HasCycle(node.Id, adj, state))
            {
                throw new UserFriendlyException("Quy trình chứa vòng lặp vô tận không hợp lệ.");
            }
        }
    }

    private static bool HasCycle(string nodeId, Dictionary<string, List<WorkflowEdge>> adj, Dictionary<string, int> state)
    {
        if (state.TryGetValue(nodeId, out var s))
        {
            return s == 1;
        }

        state[nodeId] = 1;
        foreach (var edge in adj[nodeId])
        {
            if (HasCycle(edge.Target, adj, state))
            {
                return true;
            }
        }

        state[nodeId] = 2;
        return false;
    }
}
