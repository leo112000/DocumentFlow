using System.Threading.Tasks;
using Abp.Application.Services;
using DocumentFlow.Settings.Dto;

namespace DocumentFlow.Settings;

public interface ISettingsAppService : IApplicationService
{
    Task<SystemSettingsDto> GetSystemSettingsAsync();
    Task UpdateSystemSettingsAsync(SystemSettingsDto input);
}
