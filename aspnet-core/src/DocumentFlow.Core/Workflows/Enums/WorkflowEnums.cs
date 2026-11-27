namespace DocumentFlow.Workflows;

public enum WorkflowInstanceStatus : byte
{
    Running = 0,
    Completed = 1,
    Rejected = 2,
    Returned = 3,
    Cancelled = 4
}

public enum ExecutionTokenStatus : byte
{
    Active = 0,
    Waiting = 1,
    Completed = 2,
    Cancelled = 3
}

public enum WorkflowTaskStatus : byte
{
    Pending = 0,
    Approved = 1,
    Returned = 2,
    Rejected = 3,
    Cancelled = 4
}

public enum ApprovalMode : byte
{
    Any = 0,
    All = 1
}

public enum AssigneeAction : byte
{
    Approved = 1,
    Returned = 2,
    Rejected = 3
}
