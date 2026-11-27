using System;
using System.Threading.Tasks;
using Abp.Application.Services;
using Abp.Application.Services.Dto;
using DocumentFlow.Notifications.Dto;

namespace DocumentFlow.Notifications;

public interface INotificationAppService : IApplicationService
{
    Task<GetUserNotificationsOutput> GetUserNotificationsAsync(GetUserNotificationsInput input);
    Task SetAsReadAsync(EntityDto<Guid> input);
    Task SetAllAsReadAsync();
}
