using Abp.Application.Services;
using DocumentFlow.Authorization.Accounts.Dto;
using System.Threading.Tasks;

namespace DocumentFlow.Authorization.Accounts;

public interface IAccountAppService : IApplicationService
{
    Task<IsTenantAvailableOutput> IsTenantAvailable(IsTenantAvailableInput input);

    Task<RegisterOutput> Register(RegisterInput input);
}
