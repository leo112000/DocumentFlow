using System;
using System.Linq;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Auditing;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.Extensions;
using Abp.Linq.Extensions;
using DocumentFlow.AuditLogs.Dto;
using DocumentFlow.Authorization;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.AuditLogs;

[AbpAuthorize(PermissionNames.Pages_AuditLogs)]
public class AuditLogAppService : DocumentFlowAppServiceBase, IAuditLogAppService
{
    private readonly IRepository<AuditLog, long> _auditLogRepository;

    public AuditLogAppService(IRepository<AuditLog, long> auditLogRepository)
    {
        _auditLogRepository = auditLogRepository;
    }

    public async Task<PagedResultDto<AuditLogDto>> GetListAsync(GetAuditLogsInput input)
    {
        var maxCount = Math.Clamp(input.MaxResultCount, 1, GetAuditLogsInput.MaxPageSize);

        var query = _auditLogRepository.GetAll()
            .AsNoTracking()
            .WhereIf(input.StartDate.HasValue, x => x.ExecutionTime >= input.StartDate.Value)
            .WhereIf(input.EndDate.HasValue, x => x.ExecutionTime <= input.EndDate.Value)
            .WhereIf(input.HasException == true, x => x.Exception != null && x.Exception != "")
            .WhereIf(input.HasException == false, x => x.Exception == null || x.Exception == "");

        if (!input.Keyword.IsNullOrWhiteSpace())
        {
            var kw = input.Keyword.Trim();
            query = query.Where(x =>
                (x.ServiceName != null && x.ServiceName.Contains(kw)) ||
                (x.MethodName != null && x.MethodName.Contains(kw)) ||
                (x.ClientIpAddress != null && x.ClientIpAddress.Contains(kw)) ||
                (x.Exception != null && x.Exception.Contains(kw)));
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(x => x.ExecutionTime)
            .Skip(input.SkipCount)
            .Take(maxCount)
            .Select(x => new AuditLogDto
            {
                Id = x.Id,
                UserId = x.UserId,
                ServiceName = x.ServiceName,
                MethodName = x.MethodName,
                Parameters = x.Parameters,
                ExecutionTime = x.ExecutionTime,
                ExecutionDuration = x.ExecutionDuration,
                ClientIpAddress = x.ClientIpAddress,
                BrowserInfo = x.BrowserInfo,
                Exception = x.Exception
            })
            .ToListAsync();

        var userIds = items.Where(i => i.UserId.HasValue).Select(i => i.UserId.Value).Distinct().ToList();
        if (userIds.Count > 0)
        {
            var userNames = await UserManager.Users
                .AsNoTracking()
                .Where(u => userIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.UserName);

            foreach (var item in items)
            {
                if (item.UserId.HasValue && userNames.TryGetValue(item.UserId.Value, out var name))
                {
                    item.UserName = name;
                }
            }
        }

        return new PagedResultDto<AuditLogDto>(totalCount, items);
    }
}
