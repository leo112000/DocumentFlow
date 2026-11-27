import http from '@/services/httpService';
import { L } from '@/lib/abpUtility';

export interface UserNotificationItemDto {
  id: string;
  notificationName: string;
  message: string;
  severity: number;
  state: number; // 0 = Unread, 1 = Read
  creationTime: string;
  entityId?: string;
}

export interface GetUserNotificationsOutput {
  unreadCount: number;
  totalCount: number;
  items: UserNotificationItemDto[];
}

const TITLE_KEY_MAP: Record<string, string> = {
  'DocumentFlow.TaskAssigned': 'Notif_TaskAssigned',
  'DocumentFlow.DocumentApproved': 'Notif_DocumentApproved',
  'DocumentFlow.DocumentReturned': 'Notif_DocumentReturned',
  'DocumentFlow.DocumentRejected': 'Notif_DocumentRejected',
  'DocumentFlow.DelegationReceived': 'Notif_DelegationReceived',
};

export const getNotificationTitle = (notificationName: string): string => {
  const key = TITLE_KEY_MAP[notificationName];
  return key ? L(key) : notificationName || L('Notifications');
};

export const getNotificationTargetRoute = (notificationName: string): string | null => {
  switch (notificationName) {
    case 'DocumentFlow.TaskAssigned':
      return '/pending-tasks';
    case 'DocumentFlow.DocumentApproved':
    case 'DocumentFlow.DocumentReturned':
    case 'DocumentFlow.DocumentRejected':
      return '/documents';
    case 'DocumentFlow.DelegationReceived':
      return '/delegations';
    default:
      return null;
  }
};

export const notificationService = {
  async getUserNotifications(params?: {
    state?: number;
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<GetUserNotificationsOutput> {
    const res = await http.get('/api/services/app/Notification/GetUserNotifications', {
      params: { skipCount: 0, maxResultCount: 20, ...params },
    });
    return res.data.result;
  },

  async setAsRead(id: string): Promise<void> {
    await http.post('/api/services/app/Notification/SetAsRead', { id });
  },

  async setAllAsRead(): Promise<void> {
    await http.post('/api/services/app/Notification/SetAllAsRead');
  },
};
