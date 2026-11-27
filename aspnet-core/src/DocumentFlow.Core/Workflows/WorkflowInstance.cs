using System;
using System.Collections.Generic;
using Abp.Domain.Entities;
using DocumentFlow.Documents;
using DocumentFlow.Templates;

namespace DocumentFlow.Workflows;

/// <summary>
/// Đại diện cho một vòng xử lý quy trình phê duyệt của hồ sơ (RoundNo tăng dần mỗi lần gửi lại).
/// </summary>
public class WorkflowInstance : AggregateRoot<Guid>, IMayHaveTenant
{
    public int? TenantId { get; private set; }

    int? IMayHaveTenant.TenantId
    {
        get => TenantId;
        set => TenantId = value;
    }

    public Guid DocumentId { get; private set; }

    public Document Document { get; private set; }

    public Guid TemplateVersionId { get; private set; }

    public TemplateVersion TemplateVersion { get; private set; }

    public int RoundNo { get; private set; }

    public WorkflowInstanceStatus Status { get; private set; }

    public DateTime StartedTime { get; private set; }

    public DateTime? EndedTime { get; private set; }

    public byte[] RowVersion { get; private set; }

    public ICollection<ExecutionToken> Tokens { get; private set; }

    public ICollection<WorkflowTask> Tasks { get; private set; }

    private WorkflowInstance()
    {
        Tokens = new List<ExecutionToken>();
        Tasks = new List<WorkflowTask>();
    }

    public WorkflowInstance(
        Guid id,
        Guid documentId,
        Guid templateVersionId,
        int roundNo,
        DateTime startedTime,
        int? tenantId = null)
    {
        Id = id;
        DocumentId = documentId;
        TemplateVersionId = templateVersionId;
        RoundNo = roundNo;
        StartedTime = startedTime;
        Status = WorkflowInstanceStatus.Running;
        TenantId = tenantId;
        Tokens = new List<ExecutionToken>();
        Tasks = new List<WorkflowTask>();
    }

    public void Finish(WorkflowInstanceStatus finalStatus, DateTime endedTime)
    {
        Status = finalStatus;
        EndedTime = endedTime;
    }
}
