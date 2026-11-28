using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.Delegations.Dto;

namespace DocumentFlow.Delegations;

public interface IDelegationAppService : IApplicationService
{
    Task<PagedResultDto<DelegationDto>> GetListAsync(GetDelegationsInput input);

    Task<DelegationDto> CreateAsync(CreateDelegationInput input);

    Task<ListResultDto<DelegationUserLookupDto>> GetAssignableUsersAsync();

    Task DeactivateAsync(EntityDto<Guid> input);
}
