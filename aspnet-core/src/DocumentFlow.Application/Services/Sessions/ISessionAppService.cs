using Abp.Application.Services;
using DocumentFlow.Sessions.Dto;
using System.Threading.Tasks;

namespace DocumentFlow.Sessions;

public interface ISessionAppService : IApplicationService
{
    Task<GetCurrentLoginInformationsOutput> GetCurrentLoginInformations();
}
