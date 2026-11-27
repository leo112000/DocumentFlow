using Abp.Authorization;
using Abp.Runtime.Session;
using DocumentFlow.Configuration.Dto;
using System.Threading.Tasks;

namespace DocumentFlow.Configuration;

[AbpAuthorize]
public class ConfigurationAppService : DocumentFlowAppServiceBase, IConfigurationAppService
{
    public async Task ChangeUiTheme(ChangeUiThemeInput input)
    {
        await SettingManager.ChangeSettingForUserAsync(AbpSession.ToUserIdentifier(), AppSettingNames.UiTheme, input.Theme);
    }
}
