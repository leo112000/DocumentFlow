using System;
using Abp.Domain.Entities.Auditing;
using DocumentFlow.Authorization.Users;

namespace DocumentFlow.Common;

/// <summary>
/// Bản ghi lưu trữ kết quả của các yêu cầu phê duyệt/gửi theo header Idempotency-Key để chống double-submit.
/// </summary>
public class IdempotencyRecord : CreationAuditedEntity<long>
{
    public const int MaxKeyLength = 100;
    public const int MaxRequestPathLength = 256;

    public string Key { get; private set; }

    public long UserId { get; private set; }

    public User User { get; private set; }

    public string RequestPath { get; private set; }

    public int ResponseStatus { get; private set; }

    public string ResponseBody { get; private set; }

    private IdempotencyRecord()
    {
    }

    public IdempotencyRecord(string key, long userId, string requestPath, int responseStatus, string responseBody = null)
    {
        Key = key;
        UserId = userId;
        RequestPath = requestPath;
        ResponseStatus = responseStatus;
        ResponseBody = responseBody;
    }
}
