using System;
using System.Threading.Tasks;
using Abp.Authorization;
using Abp.Configuration;
using Abp.Runtime.Session;
using Abp.UI;
using DocumentFlow.Configuration;
using DocumentFlow.Profiles.Dto;

namespace DocumentFlow.Profiles;

[AbpAuthorize]
public class ProfileAppService : DocumentFlowAppServiceBase, IProfileAppService
{
    public async Task<UserProfileDto> GetMyProfileAsync()
    {
        var user = await GetCurrentUserAsync();
        var avatarUrl = await SettingManager.GetSettingValueForUserAsync(
            AppSettingNames.UserAvatar,
            AbpSession.ToUserIdentifier());

        return new UserProfileDto
        {
            Id = user.Id,
            UserName = user.UserName,
            Name = user.Name,
            Surname = user.Surname,
            EmailAddress = user.EmailAddress,
            AvatarUrl = string.IsNullOrWhiteSpace(avatarUrl) ? null : avatarUrl
        };
    }

    public async Task<UserProfileDto> UpdateMyProfileAsync(UpdateMyProfileInput input)
    {
        var user = await GetCurrentUserAsync();

        if (!string.IsNullOrWhiteSpace(input.AvatarUrl))
        {
            var trimmed = input.AvatarUrl.Trim();
            if (!trimmed.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase) &&
                !trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase) &&
                !trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase))
            {
                throw new UserFriendlyException("Định dạng ảnh đại diện không hợp lệ.");
            }
        }

        user.Name = input.Name.Trim();
        user.Surname = input.Surname.Trim();
        user.EmailAddress = input.EmailAddress.Trim();
        user.SetNormalizedNames();

        CheckErrors(await UserManager.UpdateAsync(user));

        await SettingManager.ChangeSettingForUserAsync(
            AbpSession.ToUserIdentifier(),
            AppSettingNames.UserAvatar,
            input.AvatarUrl?.Trim() ?? string.Empty);

        return await GetMyProfileAsync();
    }
}
