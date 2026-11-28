using Abp.Application.Services.Dto;

namespace DocumentFlow.Delegations.Dto;

public class DelegationUserLookupDto : EntityDto<long>
{
    public string UserName { get; set; }

    public string FullName { get; set; }
}
