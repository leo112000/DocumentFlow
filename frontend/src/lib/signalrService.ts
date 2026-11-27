import * as signalR from '@microsoft/signalr';
import { notification } from 'antd';
import AppConsts from '@/lib/appconst';
import { getAbp } from '@/lib/abpUtility';
import { getNotificationTitle } from '@/services/notificationService';
import { useNotificationStore } from '@/stores/useNotificationStore';

class SignalRService {
  private connection: signalR.HubConnection | null = null;

  public async start() {
    if (this.connection && this.connection.state !== signalR.HubConnectionState.Disconnected) {
      return;
    }

    const baseUrl = AppConsts.remoteServiceBaseUrl.replace(/\/+$/, '');
    const abp = getAbp();

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${baseUrl}/signalr`, {
        accessTokenFactory: () => abp?.auth?.getToken?.() || '',
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.connection.on('getNotification', (payload: any) => {
      const notificationName = payload?.notification?.notificationName || '';
      const title = getNotificationTitle(notificationName);
      const msg =
        payload?.notification?.data?.message ||
        payload?.notification?.data?.properties?.Message ||
        '';
      const id =
        payload?.id || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const createdAt = payload?.notification?.creationTime
        ? new Date(payload.notification.creationTime).toLocaleString()
        : new Date().toLocaleString();

      useNotificationStore.getState().addFromSignalR({
        id,
        notificationName,
        title,
        message: String(msg),
        createdAt,
        entityId: payload?.notification?.entityId,
      });

      const severity = payload?.notification?.severity;
      if (severity === 1) {
        notification.success({ message: title, description: String(msg) });
      } else if (severity === 2) {
        notification.warning({ message: title, description: String(msg) });
      } else if (severity === 3 || severity === 4) {
        notification.error({ message: title, description: String(msg) });
      } else {
        notification.info({ message: title, description: String(msg) });
      }
    });

    this.connection.onreconnecting(() => {
      useNotificationStore.getState().setConnected(false);
    });

    this.connection.onreconnected(() => {
      useNotificationStore.getState().setConnected(true);
    });

    this.connection.onclose(() => {
      useNotificationStore.getState().setConnected(false);
    });

    try {
      await this.connection.start();
      useNotificationStore.getState().setConnected(true);
    } catch (err) {
      console.warn('SignalR connection failed:', err);
      useNotificationStore.getState().setConnected(false);
    }
  }

  public async stop() {
    if (this.connection) {
      try {
        await this.connection.stop();
      } catch {
        // ignore stop errors
      }
      this.connection = null;
      useNotificationStore.getState().setConnected(false);
    }
  }
}

export const signalRService = new SignalRService();
