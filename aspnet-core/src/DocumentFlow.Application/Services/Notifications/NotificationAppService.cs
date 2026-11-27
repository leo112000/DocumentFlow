using System;
using System.Linq;
using System.Threading.Tasks;
using Abp.Application.Services.Dto;
using Abp.Authorization;
using Abp.Notifications;
using Abp.Runtime.Session;
using DocumentFlow.Notifications.Dto;

namespace DocumentFlow.Notifications;

[AbpAuthorize]
public class NotificationAppService : DocumentFlowAppServiceBase, INotificationAppService
{
    private readonly IUserNotificationManager _userNotificationManager;

    public NotificationAppService(IUserNotificationManager userNotificationManager)
    {
        _userNotificationManager = userNotificationManager;
    }

    public async Task<GetUserNotificationsOutput> GetUserNotificationsAsync(GetUserNotificationsInput input)
    {
        var user = AbpSession.ToUserIdentifier();
        var maxCount = Math.Clamp(input.MaxResultCount, 1, 50);

        var unreadCount = await _userNotificationManager.GetUserNotificationCountAsync(
            user, UserNotificationState.Unread);

        var totalCount = await _userNotificationManager.GetUserNotificationCountAsync(
            user, input.State);

        var notifications = await _userNotificationManager.GetUserNotificationsAsync(
            user, input.State, input.SkipCount, maxCount);

        var items = notifications.Select(n =>
        {
            var data = n.Notification?.Data;
            var msg = (data as MessageNotificationData)?.Message
                ?? data?.Properties?["Message"]?.ToString()
                ?? string.Empty;

            return new UserNotificationItemDto
            {
                Id = n.Id,
                NotificationName = n.Notification?.NotificationName ?? string.Empty,
                Message = msg,
                Severity = n.Notification?.Severity ?? NotificationSeverity.Info,
                State = n.State,
                CreationTime = n.Notification?.CreationTime ?? DateTime.UtcNow,
                EntityId = n.Notification?.EntityId?.ToString()
            };
        }).ToList();

        return new GetUserNotificationsOutput
        {
            UnreadCount = unreadCount,
            TotalCount = totalCount,
            Items = items
        };
    }

    public async Task SetAsReadAsync(EntityDto<Guid> input)
    {
        await _userNotificationManager.UpdateUserNotificationStateAsync(
            AbpSession.TenantId, input.Id, UserNotificationState.Read);
    }

    public async Task SetAllAsReadAsync()
    {
        await _userNotificationManager.UpdateAllUserNotificationStatesAsync(
            AbpSession.ToUserIdentifier(), UserNotificationState.Read);
    }
}
