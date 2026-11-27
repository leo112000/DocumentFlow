import { create } from 'zustand';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface NotificationState {
  connected: boolean;
  notifications: AppNotification[];
  setConnected: (connected: boolean) => void;
  addNotification: (item: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  connected: false,
  notifications: [],

  setConnected: (connected) => set({ connected }),

  addNotification: (item) =>
    set((state) => ({
      notifications: [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toLocaleTimeString(),
          read: false,
          ...item,
        },
        ...state.notifications,
      ],
    })),

  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));
