using System;
using Abp.Domain.Entities;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Delegations;

namespace DocumentFlow.Workflows;

/// <summary>
/// Người xử lý được giao cho một nhiệm vụ phê duyệt.
/// </summary>
public class WorkflowTaskAssignee : Entity<long>
{
    public const int MaxCommentLength = 2000;

    public Guid TaskId { get; private set; }

    public WorkflowTask Task { get; private set; }

    public long UserId { get; private set; }

    public User User { get; private set; }

    public long? OriginalUserId { get; private set; }

    public User OriginalUser { get; private set; }

    public Guid? DelegationId { get; private set; }

    public Delegation Delegation { get; private set; }

    public AssigneeAction? Action { get; private set; }

    public string Comment { get; private set; }

    public DateTime? ActedTime { get; private set; }

    private WorkflowTaskAssignee()
    {
    }

    public WorkflowTaskAssignee(
        Guid taskId,
        long userId,
        long? originalUserId = null,
        Guid? delegationId = null)
    {
        TaskId = taskId;
        UserId = userId;
        OriginalUserId = originalUserId;
        DelegationId = delegationId;
    }

    public void RecordAction(AssigneeAction action, string comment, DateTime actedTime)
    {
        Action = action;
        Comment = comment;
        ActedTime = actedTime;
    }
}
