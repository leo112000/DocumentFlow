using System;
using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Workflows;

namespace DocumentFlow.Documents;

/// <summary>
/// Lịch sử thao tác trên hồ sơ (Append-only audit trail).
/// </summary>
public class DocumentHistory : CreationAuditedEntity<long>, IMayHaveTenant
{
    public const int MaxNodeIdLength = 64;
    public const int MaxStepNameLength = 256;
    public const int MaxCommentLength = 2000;

    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public Guid DocumentId { get; private set; }

    public Document Document { get; private set; }

    public Guid? InstanceId { get; private set; }

    public WorkflowInstance Instance { get; private set; }

    public Guid? TaskId { get; private set; }

    public WorkflowTask Task { get; private set; }

    public string NodeId { get; private set; }

    public string StepName { get; private set; }

    public DocumentHistoryAction Action { get; private set; }

    public long? ActorUserId { get; private set; }

    public User ActorUser { get; private set; }

    public long? OnBehalfOfUserId { get; private set; }

    public User OnBehalfOfUser { get; private set; }

    public string Comment { get; private set; }

    public string DataSnapshot { get; private set; }

    private DocumentHistory()
    {
    }

    public DocumentHistory(
        Guid documentId,
        DocumentHistoryAction action,
        long? actorUserId = null,
        long? onBehalfOfUserId = null,
        Guid? instanceId = null,
        Guid? taskId = null,
        string nodeId = null,
        string stepName = null,
        string comment = null,
        string dataSnapshot = null,
        int? tenantId = null)
    {
        DocumentId = documentId;
        Action = action;
        ActorUserId = actorUserId;
        OnBehalfOfUserId = onBehalfOfUserId;
        InstanceId = instanceId;
        TaskId = taskId;
        NodeId = nodeId;
        StepName = stepName;
        Comment = comment;
        DataSnapshot = dataSnapshot;
        TenantId = tenantId;
    }
}
