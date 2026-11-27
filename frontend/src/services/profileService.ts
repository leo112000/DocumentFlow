import http from '@/services/httpService';

export interface UserProfileDto {
  id: number;
  userName: string;
  name: string;
  surname: string;
  emailAddress: string;
  avatarUrl?: string | null;
}

export interface UpdateMyProfileInput {
  name: string;
  surname: string;
  emailAddress: string;
  avatarUrl?: string | null;
}

export const profileService = {
  async getMyProfile(): Promise<UserProfileDto> {
    const res = await http.get('/api/services/app/Profile/GetMyProfile');
    return res.data.result;
  },

  async updateMyProfile(input: UpdateMyProfileInput): Promise<UserProfileDto> {
    const res = await http.put('/api/services/app/Profile/UpdateMyProfile', input);
    return res.data.result;
  },
};
