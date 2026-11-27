using System;
using System.Collections.Generic;
using Abp.Domain.Entities;

namespace DocumentFlow.Workflows;

/// <summary>
/// Đại diện cho vị trí thực thi (token) trong đồ thị quy trình phê duyệt.
/// </summary>
public class ExecutionToken : Entity<Guid>
{
    public const int MaxNodeIdLength = 64;

    public Guid InstanceId { get; private set; }

    public WorkflowInstance Instance { get; private set; }

    public string NodeId { get; private set; }

    public Guid? ParentTokenId { get; private set; }

    public ExecutionToken ParentToken { get; private set; }

    public string SplitNodeId { get; private set; }

    public ExecutionTokenStatus Status { get; private set; }

    public DateTime CreationTime { get; private set; }

    public DateTime? CompletedTime { get; private set; }

    public ICollection<ExecutionToken> ChildTokens { get; private set; }

    private ExecutionToken()
    {
        ChildTokens = new List<ExecutionToken>();
    }

    public ExecutionToken(
        Guid id,
        Guid instanceId,
        string nodeId,
        DateTime creationTime,
        Guid? parentTokenId = null,
        string splitNodeId = null)
    {
        Id = id;
        InstanceId = instanceId;
        NodeId = nodeId;
        CreationTime = creationTime;
        ParentTokenId = parentTokenId;
        SplitNodeId = splitNodeId;
        Status = ExecutionTokenStatus.Active;
        ChildTokens = new List<ExecutionToken>();
    }

    public void Complete(DateTime completedTime)
    {
        Status = ExecutionTokenStatus.Completed;
        CompletedTime = completedTime;
    }

    public void Cancel()
    {
        Status = ExecutionTokenStatus.Cancelled;
    }
}
