using System;
using System.Collections.Generic;
using Abp.Domain.Entities;
using DocumentFlow.Documents;

namespace DocumentFlow.Workflows;

/// <summary>
/// Một nhiệm vụ phê duyệt tại một bước trong quy trình.
/// </summary>
public class WorkflowTask : Entity<Guid>, IMayHaveTenant
{
    public const int MaxNodeIdLength = 64;
    public const int MaxStepNameLength = 256;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public Guid InstanceId { get; private set; }

    public WorkflowInstance Instance { get; private set; }

    public Guid DocumentId { get; private set; }

    public Document Document { get; private set; }

    public Guid TokenId { get; private set; }

    public ExecutionToken Token { get; private set; }

    public string NodeId { get; private set; }

    public string StepName { get; private set; }

    public ApprovalMode ApprovalMode { get; private set; }

    public WorkflowTaskStatus Status { get; private set; }

    public DateTime? DueTime { get; private set; }

    public DateTime CreationTime { get; private set; }

    public DateTime? CompletedTime { get; private set; }

    public byte[] RowVersion { get; private set; }

    public ICollection<WorkflowTaskAssignee> Assignees { get; private set; }

    private WorkflowTask()
    {
        Assignees = new List<WorkflowTaskAssignee>();
    }

    public WorkflowTask(
        Guid id,
        Guid instanceId,
        Guid documentId,
        Guid tokenId,
        string nodeId,
        string stepName,
        ApprovalMode approvalMode,
        DateTime creationTime,
        DateTime? dueTime = null,
        int? tenantId = null)
    {
        Id = id;
        InstanceId = instanceId;
        DocumentId = documentId;
        TokenId = tokenId;
        NodeId = nodeId;
        StepName = stepName;
        ApprovalMode = approvalMode;
        CreationTime = creationTime;
        DueTime = dueTime;
        Status = WorkflowTaskStatus.Pending;
        TenantId = tenantId;
        Assignees = new List<WorkflowTaskAssignee>();
    }

    public void Complete(WorkflowTaskStatus status, DateTime completedTime)
    {
        Status = status;
        CompletedTime = completedTime;
    }
}
