namespace DocumentFlow.Documents;

public enum DocumentStatus : byte
{
    Draft = 0,
    InProgress = 1,
    Returned = 2,
    Approved = 3,
    Rejected = 4,
    Cancelled = 5
}
