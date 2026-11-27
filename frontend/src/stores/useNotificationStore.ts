import { create } from 'zustand';
import { getNotificationTitle, notificationService } from '@/services/notificationService';

export interface AppNotification {
  id: string;
  notificationName: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  entityId?: string;
}

interface NotificationState {
  connected: boolean;
  loading: boolean;
  notifications: AppNotification[];
  setConnected: (connected: boolean) => void;
  loadNotifications: () => Promise<void>;
  addFromSignalR: (item: Omit<AppNotification, 'read'>) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  connected: false,
  loading: false,
  notifications: [],

  setConnected: (connected) => set({ connected }),

  loadNotifications: async () => {
    set({ loading: true });
    try {
      const res = await notificationService.getUserNotifications({ maxResultCount: 20 });
      set({
        notifications: res.items.map((item) => ({
          id: item.id,
          notificationName: item.notificationName,
          title: getNotificationTitle(item.notificationName),
          message: item.message,
          createdAt: new Date(item.creationTime).toLocaleString(),
          read: item.state === 1,
          entityId: item.entityId,
        })),
      });
    } catch {
      // Non-blocking on initial load
    } finally {
      set({ loading: false });
    }
  },

  addFromSignalR: (item) =>
    set((state) => {
      if (state.notifications.some((n) => n.id === item.id)) {
        return state;
      }
      return {
        notifications: [{ ...item, read: false }, ...state.notifications].slice(0, 30),
      };
    }),

  markAsRead: async (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    try {
      await notificationService.setAsRead(id);
    } catch {
      // ignore if local-only
    }
  },

  markAllAsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
    try {
      await notificationService.setAllAsRead();
    } catch {
      // ignore
    }
  },
}));
