using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace DocumentFlow.Workflows.Engine;

public static class WorkflowNodeTypes
{
    public const string Start = "start";
    public const string Approval = "approval";
    public const string Condition = "condition";
    public const string ParallelSplit = "parallelSplit";
    public const string ParallelJoin = "parallelJoin";
    public const string End = "end";
}

public static class AssigneeTypes
{
    public const string SpecificUsers = "specificUsers";
    public const string Role = "role";
    public const string OrganizationUnit = "organizationUnit";
    public const string CreatorOuRole = "creatorOuRole";
    public const string SpecificOuRole = "specificOuRole";
}

public class WorkflowDefinitionModel
{
    [JsonPropertyName("nodes")]
    public List<WorkflowNode> Nodes { get; set; } = new List<WorkflowNode>();

    [JsonPropertyName("edges")]
    public List<WorkflowEdge> Edges { get; set; } = new List<WorkflowEdge>();
}

public class WorkflowNode
{
    [JsonPropertyName("id")]
    public string Id { get; set; }

    [JsonPropertyName("type")]
    public string Type { get; set; }

    [JsonPropertyName("label")]
    public string Label { get; set; }

    [JsonPropertyName("approvalMode")]
    public ApprovalMode ApprovalMode { get; set; } = ApprovalMode.Any;

    [JsonPropertyName("assigneeConfig")]
    public AssigneeConfig AssigneeConfig { get; set; }
}

public class AssigneeConfig
{
    [JsonPropertyName("type")]
    public string Type { get; set; }

    [JsonPropertyName("userIds")]
    public List<long> UserIds { get; set; } = new List<long>();

    [JsonPropertyName("roleId")]
    public int? RoleId { get; set; }

    [JsonPropertyName("roleName")]
    public string RoleName { get; set; }

    [JsonPropertyName("organizationUnitId")]
    public long? OrganizationUnitId { get; set; }
}

public class WorkflowEdge
{
    [JsonPropertyName("id")]
    public string Id { get; set; }

    [JsonPropertyName("source")]
    public string Source { get; set; }

    [JsonPropertyName("target")]
    public string Target { get; set; }

    [JsonPropertyName("label")]
    public string Label { get; set; }

    [JsonPropertyName("isDefault")]
    public bool IsDefault { get; set; }

    [JsonPropertyName("condition")]
    public object Condition { get; set; }
}
