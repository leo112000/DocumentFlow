using System;
using System.Collections.Generic;
using Abp.Application.Services.Dto;
using Abp.Notifications;

namespace DocumentFlow.Notifications.Dto;

public class GetUserNotificationsInput : PagedResultRequestDto
{
    public UserNotificationState? State { get; set; }
}

public class GetUserNotificationsOutput : PagedResultDto<UserNotificationItemDto>
{
    public int UnreadCount { get; set; }
}

public class UserNotificationItemDto
{
    public Guid Id { get; set; }
    public string NotificationName { get; set; }
    public string Message { get; set; }
    public NotificationSeverity Severity { get; set; }
    public UserNotificationState State { get; set; }
    public DateTime CreationTime { get; set; }
    public string EntityId { get; set; }
}
