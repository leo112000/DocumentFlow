using System.Threading.Tasks;
using Abp.Application.Services;
using DocumentFlow.Profiles.Dto;

namespace DocumentFlow.Profiles;

public interface IProfileAppService : IApplicationService
{
    Task<UserProfileDto> GetMyProfileAsync();
    Task<UserProfileDto> UpdateMyProfileAsync(UpdateMyProfileInput input);
}
