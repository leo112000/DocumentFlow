import http from './httpService';
import type { PagedResultDto } from './dto/common';

export interface DelegationUserLookupDto {
  id: number;
  userName: string;
  fullName: string;
}

export interface DelegationDto {
  id: string;
  fromUserId: number;
  fromUserName: string;
  toUserId: number;
  toUserName: string;
  startDate: string;
  endDate: string;
  reason?: string;
  isActive: boolean;
  creationTime: string;
}

export const delegationService = {
  async getList(params: {
    keyword?: string;
    isActive?: boolean;
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<PagedResultDto<DelegationDto>> {
    const res = await http.get('/api/services/app/Delegation/GetList', { params });
    return res.data.result;
  },

  async create(input: {
    toUserId: number;
    startDate: string;
    endDate: string;
    reason?: string;
  }): Promise<DelegationDto> {
    const res = await http.post('/api/services/app/Delegation/Create', input);
    return res.data.result;
  },

  async deactivate(id: string): Promise<void> {
    await http.post('/api/services/app/Delegation/Deactivate', null, { params: { id } });
  },

  async getAssignableUsers(): Promise<DelegationUserLookupDto[]> {
    const res = await http.get('/api/services/app/Delegation/GetAssignableUsers');
    return res.data.result.items;
  },
};
