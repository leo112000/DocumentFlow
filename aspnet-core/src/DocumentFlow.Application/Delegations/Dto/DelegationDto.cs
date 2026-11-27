using System;
using Abp.Application.Services.Dto;

namespace DocumentFlow.Delegations.Dto;

public class DelegationDto : EntityDto<Guid>
{
    public long FromUserId { get; set; }

    public string FromUserName { get; set; }

    public long ToUserId { get; set; }

    public string ToUserName { get; set; }

    public DateTime StartDate { get; set; }

    public DateTime EndDate { get; set; }

    public string Reason { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreationTime { get; set; }
}
