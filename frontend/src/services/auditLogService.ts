import http from '@/services/httpService';
import type { PagedResultDto } from '@/services/dto/common';

export interface AuditLogDto {
  id: number;
  userId?: number;
  userName?: string;
  serviceName?: string;
  methodName?: string;
  parameters?: string;
  executionTime: string;
  executionDuration: number;
  clientIpAddress?: string;
  browserInfo?: string;
  exception?: string;
}

export const auditLogService = {
  async getList(params: {
    keyword?: string;
    startDate?: string;
    endDate?: string;
    hasException?: boolean;
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<PagedResultDto<AuditLogDto>> {
    const res = await http.get('/api/services/app/AuditLog/GetList', { params });
    return res.data.result;
  },
};
