using System;
using Abp.Application.Services.Dto;

namespace DocumentFlow.AuditLogs.Dto;

public class GetAuditLogsInput : PagedResultRequestDto
{
    public const int MaxPageSize = 100;

    public string Keyword { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public bool? HasException { get; set; }
}

public class AuditLogDto : EntityDto<long>
{
    public long? UserId { get; set; }
    public string UserName { get; set; }
    public string ServiceName { get; set; }
    public string MethodName { get; set; }
    public string Parameters { get; set; }
    public DateTime ExecutionTime { get; set; }
    public int ExecutionDuration { get; set; }
    public string ClientIpAddress { get; set; }
    public string BrowserInfo { get; set; }
    public string Exception { get; set; }
}
