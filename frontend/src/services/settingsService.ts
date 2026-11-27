import http from '@/services/httpService';

export interface SystemSettingsDto {
  appName: string;
  appLogoUrl?: string | null;
  documentPrefix: string;
  maxAttachmentSizeMb: number;
  enableRealtimeNotification: boolean;
}

export const settingsService = {
  async getSystemSettings(): Promise<SystemSettingsDto> {
    const res = await http.get('/api/services/app/Settings/GetSystemSettings');
    return res.data.result;
  },

  async updateSystemSettings(input: SystemSettingsDto): Promise<void> {
    await http.put('/api/services/app/Settings/UpdateSystemSettings', input);
  },
};
