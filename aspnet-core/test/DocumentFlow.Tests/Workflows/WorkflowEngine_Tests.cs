using System;
using System.Collections.Generic;
using System.Text.Json;
using Abp.UI;
using DocumentFlow.Workflows;
using DocumentFlow.Workflows.Engine;
using Shouldly;
using Xunit;

namespace DocumentFlow.Tests.Workflows;

public class WorkflowEngine_Tests
{
    private readonly WorkflowEngine _engine = new();

    [Fact]
    public void ConditionEvaluator_Should_Evaluate_Complex_Ast()
    {
        var json = """
        {
          "op": "and",
          "children": [
            { "op": ">=", "left": { "field": "amount" }, "right": { "const": 10000000 } },
            { "op": "<",  "left": { "field": "amount" }, "right": { "const": 100000000 } },
            { "op": "==", "left": { "field": "category" }, "right": { "const": "IT" } }
          ]
        }
        """;

        using var doc = JsonDocument.Parse(json);
        var match = ConditionEvaluator.Evaluate(doc.RootElement, new Dictionary<string, object>
        {
            ["amount"] = 25000000m,
            ["category"] = "IT"
        });
        match.ShouldBeTrue();

        var notMatch = ConditionEvaluator.Evaluate(doc.RootElement, new Dictionary<string, object>
        {
            ["amount"] = 5000000m,
            ["category"] = "IT"
        });
        notMatch.ShouldBeFalse();
    }

    [Fact]
    public void Validator_Should_Reject_Isolated_Nodes_And_Cycles()
    {
        var isolatedJson = """
        {
          "nodes": [
            { "id": "s", "type": "start" },
            { "id": "a1", "type": "approval", "label": "Duyệt", "assigneeConfig": { "type": "role", "roleName": "Manager" } },
            { "id": "orphan", "type": "approval", "label": "Cô lập", "assigneeConfig": { "type": "role", "roleName": "Admin" } },
            { "id": "e", "type": "end" }
          ],
          "edges": [
            { "id": "e1", "source": "s", "target": "a1" },
            { "id": "e2", "source": "a1", "target": "e" }
          ]
        }
        """;

        Should.Throw<UserFriendlyException>(() =>
            WorkflowDefinitionValidator.ParseAndValidate(isolatedJson));

        var cycleJson = """
        {
          "nodes": [
            { "id": "s", "type": "start" },
            { "id": "a1", "type": "approval", "label": "B1", "assigneeConfig": { "type": "role", "roleName": "R1" } },
            { "id": "a2", "type": "approval", "label": "B2", "assigneeConfig": { "type": "role", "roleName": "R2" } },
            { "id": "e", "type": "end" }
          ],
          "edges": [
            { "id": "e1", "source": "s", "target": "a1" },
            { "id": "e2", "source": "a1", "target": "a2" },
            { "id": "e3", "source": "a2", "target": "a1" }
          ]
        }
        """;

        Should.Throw<UserFriendlyException>(() =>
            WorkflowDefinitionValidator.ParseAndValidate(cycleJson));
    }

    [Fact]
    public void Engine_Should_Execute_Conditional_And_Parallel_Workflow()
    {
        // Quy trình: Start -> Trưởng phòng -> Condition:
        // Nếu amount >= 100M -> ParallelSplit -> (Kế toán trưởng || Giám đốc) -> ParallelJoin -> End
        // Ngược lại (default) -> End
        var workflowJson = """
        {
          "nodes": [
            { "id": "start", "type": "start" },
            { "id": "tp", "type": "approval", "label": "Trưởng phòng duyệt", "assigneeConfig": { "type": "creatorOuRole", "roleName": "TruongPhong" } },
            { "id": "cond", "type": "condition", "label": "Kiểm tra hạn mức" },
            { "id": "split", "type": "parallelSplit", "label": "Duyệt song song" },
            { "id": "ktt", "type": "approval", "label": "Kế toán trưởng", "assigneeConfig": { "type": "role", "roleName": "KeToanTruong" } },
            { "id": "gd", "type": "approval", "label": "Ban Giám đốc", "assigneeConfig": { "type": "role", "roleName": "GiamDoc" } },
            { "id": "join", "type": "parallelJoin", "label": "Gộp nhánh" },
            { "id": "end", "type": "end" }
          ],
          "edges": [
            { "id": "e1", "source": "start", "target": "tp" },
            { "id": "e2", "source": "tp", "target": "cond" },
            {
              "id": "e3", "source": "cond", "target": "split", "isDefault": false,
              "condition": { "op": ">=", "left": { "field": "amount" }, "right": { "const": 100000000 } }
            },
            { "id": "e4", "source": "cond", "target": "end", "isDefault": true },
            { "id": "e5", "source": "split", "target": "ktt" },
            { "id": "e6", "source": "split", "target": "gd" },
            { "id": "e7", "source": "ktt", "target": "join" },
            { "id": "e8", "source": "gd", "target": "join" },
            { "id": "e9", "source": "join", "target": "end" }
          ]
        }
        """;

        var def = WorkflowDefinitionValidator.ParseAndValidate(workflowJson);

        // 1. Start với amount = 150M
        var formData = new Dictionary<string, object> { ["amount"] = 150000000m };
        var startRes = _engine.Start(def, formData);
        startRes.IsWorkflowCompleted.ShouldBeFalse();
        startRes.NewTasks.Count.ShouldBe(1);
        startRes.NewTasks[0].NodeId.ShouldBe("tp");

        // 2. Trưởng phòng duyệt -> rẽ sang ParallelSplit -> tạo 2 task song song (ktt & gd)
        var tpToken = new TokenRuntimeState { TokenId = Guid.NewGuid(), NodeId = "tp", Status = ExecutionTokenStatus.Waiting };
        var afterTp = _engine.AdvanceAfterApproval(def, formData, tpToken, new[] { tpToken });

        afterTp.IsWorkflowCompleted.ShouldBeFalse();
        afterTp.NewTasks.Count.ShouldBe(2);
        afterTp.NewTasks.ShouldContain(t => t.NodeId == "ktt" && t.SplitNodeId == "split");
        afterTp.NewTasks.ShouldContain(t => t.NodeId == "gd" && t.SplitNodeId == "split");

        // 3. Kế toán trưởng duyệt trước -> chạm ParallelJoin -> phải chờ Giám đốc (chưa completed)
        var kttToken = new TokenRuntimeState { TokenId = Guid.NewGuid(), NodeId = "ktt", SplitNodeId = "split", Status = ExecutionTokenStatus.Waiting };
        var gdToken = new TokenRuntimeState { TokenId = Guid.NewGuid(), NodeId = "gd", SplitNodeId = "split", Status = ExecutionTokenStatus.Waiting };

        var afterKtt = _engine.AdvanceAfterApproval(def, formData, kttToken, new[] { kttToken, gdToken });
        afterKtt.IsWorkflowCompleted.ShouldBeFalse();
        afterKtt.NewTasks.Count.ShouldBe(0);

        // 4. Giám đốc duyệt nốt -> cả 2 xong -> qua ParallelJoin tới End -> Completed!
        kttToken.Status = ExecutionTokenStatus.Completed;
        var afterGd = _engine.AdvanceAfterApproval(def, formData, gdToken, new[] { kttToken, gdToken });
        afterGd.IsWorkflowCompleted.ShouldBeTrue();
    }
}
