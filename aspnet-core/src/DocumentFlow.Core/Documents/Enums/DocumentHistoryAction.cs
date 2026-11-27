namespace DocumentFlow.Documents;

public enum DocumentHistoryAction : byte
{
    Created = 0,
    Updated = 1,
    Submitted = 2,
    Approved = 3,
    Returned = 4,
    Rejected = 5,
    Cancelled = 6,
    StepStarted = 7,
    Completed = 8,
    Resubmitted = 9
}
