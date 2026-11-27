import * as signalR from '@microsoft/signalr';
import { notification } from 'antd';
import AppConsts from '@/lib/appconst';
import { getAbp } from '@/lib/abpUtility';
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
      const title = payload?.notification?.notificationName || 'Notification';
      const msg =
        payload?.notification?.data?.message ||
        payload?.notification?.data?.properties?.Message ||
        JSON.stringify(payload?.notification?.data || {});

      useNotificationStore.getState().addNotification({ title, message: String(msg) });
      notification.info({ message: title, description: String(msg) });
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
