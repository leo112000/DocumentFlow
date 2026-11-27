using System;
using System.Globalization;
using System.Threading.Tasks;
using Abp.Authorization;
using Abp.Configuration;
using Abp.UI;
using DocumentFlow.Authorization;
using DocumentFlow.Configuration;
using DocumentFlow.Settings.Dto;

namespace DocumentFlow.Settings;

[AbpAuthorize(PermissionNames.Pages_Settings)]
public class SettingsAppService : DocumentFlowAppServiceBase, ISettingsAppService
{
    public async Task<SystemSettingsDto> GetSystemSettingsAsync()
    {
        if (AbpSession.TenantId.HasValue)
        {
            var tenantId = AbpSession.TenantId.Value;
            var appName = await SettingManager.GetSettingValueForTenantAsync(AppSettingNames.AppName, tenantId);
            var appLogo = await SettingManager.GetSettingValueForTenantAsync(AppSettingNames.AppLogoUrl, tenantId);

            return new SystemSettingsDto
            {
                AppName = string.IsNullOrWhiteSpace(appName) ? "DocumentFlow" : appName,
                AppLogoUrl = string.IsNullOrWhiteSpace(appLogo) ? null : appLogo,
                DocumentPrefix = await SettingManager.GetSettingValueForTenantAsync(AppSettingNames.DocumentPrefix, tenantId),
                MaxAttachmentSizeMb = await SettingManager.GetSettingValueForTenantAsync<int>(AppSettingNames.MaxAttachmentSizeMb, tenantId),
                EnableRealtimeNotification = await SettingManager.GetSettingValueForTenantAsync<bool>(AppSettingNames.EnableRealtimeNotification, tenantId)
            };
        }

        var hostAppName = await SettingManager.GetSettingValueForApplicationAsync(AppSettingNames.AppName);
        var hostAppLogo = await SettingManager.GetSettingValueForApplicationAsync(AppSettingNames.AppLogoUrl);

        return new SystemSettingsDto
        {
            AppName = string.IsNullOrWhiteSpace(hostAppName) ? "DocumentFlow" : hostAppName,
            AppLogoUrl = string.IsNullOrWhiteSpace(hostAppLogo) ? null : hostAppLogo,
            DocumentPrefix = await SettingManager.GetSettingValueForApplicationAsync(AppSettingNames.DocumentPrefix),
            MaxAttachmentSizeMb = await SettingManager.GetSettingValueForApplicationAsync<int>(AppSettingNames.MaxAttachmentSizeMb),
            EnableRealtimeNotification = await SettingManager.GetSettingValueForApplicationAsync<bool>(AppSettingNames.EnableRealtimeNotification)
        };
    }

    public async Task UpdateSystemSettingsAsync(SystemSettingsDto input)
    {
        if (!string.IsNullOrWhiteSpace(input.AppLogoUrl))
        {
            var trimmedLogo = input.AppLogoUrl.Trim();
            if (!trimmedLogo.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase) &&
                !trimmedLogo.StartsWith("https://", StringComparison.OrdinalIgnoreCase) &&
                !trimmedLogo.StartsWith("http://", StringComparison.OrdinalIgnoreCase))
            {
                throw new UserFriendlyException("Định dạng logo ứng dụng không hợp lệ.");
            }
        }

        var appName = input.AppName.Trim();
        var appLogo = input.AppLogoUrl?.Trim() ?? string.Empty;
        var prefix = input.DocumentPrefix.Trim().ToUpperInvariant();
        var maxMb = input.MaxAttachmentSizeMb.ToString(CultureInfo.InvariantCulture);
        var enableNotif = input.EnableRealtimeNotification ? "true" : "false";

        if (AbpSession.TenantId.HasValue)
        {
            var tenantId = AbpSession.TenantId.Value;
            await SettingManager.ChangeSettingForTenantAsync(tenantId, AppSettingNames.AppName, appName);
            await SettingManager.ChangeSettingForTenantAsync(tenantId, AppSettingNames.AppLogoUrl, appLogo);
            await SettingManager.ChangeSettingForTenantAsync(tenantId, AppSettingNames.DocumentPrefix, prefix);
            await SettingManager.ChangeSettingForTenantAsync(tenantId, AppSettingNames.MaxAttachmentSizeMb, maxMb);
            await SettingManager.ChangeSettingForTenantAsync(tenantId, AppSettingNames.EnableRealtimeNotification, enableNotif);
            return;
        }

        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.AppName, appName);
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.AppLogoUrl, appLogo);
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.DocumentPrefix, prefix);
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.MaxAttachmentSizeMb, maxMb);
        await SettingManager.ChangeSettingForApplicationAsync(AppSettingNames.EnableRealtimeNotification, enableNotif);
    }
}
