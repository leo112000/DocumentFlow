using Abp.Configuration;
using System.Collections.Generic;

namespace DocumentFlow.Configuration;

public class AppSettingProvider : SettingProvider
{
    public override IEnumerable<SettingDefinition> GetSettingDefinitions(SettingDefinitionProviderContext context)
    {
        return new[]
        {
            new SettingDefinition(AppSettingNames.UiTheme, "red", scopes: SettingScopes.Application | SettingScopes.Tenant | SettingScopes.User, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.UserAvatar, string.Empty, scopes: SettingScopes.User, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.DocumentPrefix, "DOC", scopes: SettingScopes.Application | SettingScopes.Tenant, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.MaxAttachmentSizeMb, "20", scopes: SettingScopes.Application | SettingScopes.Tenant, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.EnableRealtimeNotification, "true", scopes: SettingScopes.Application | SettingScopes.Tenant, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.AppName, "DocumentFlow", scopes: SettingScopes.Application | SettingScopes.Tenant, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider()),
            new SettingDefinition(AppSettingNames.AppLogoUrl, string.Empty, scopes: SettingScopes.Application | SettingScopes.Tenant, clientVisibilityProvider: new VisibleSettingClientVisibilityProvider())
        };
    }
}
