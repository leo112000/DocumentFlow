import http from '@/services/httpService';
import type { EntityDto, PagedResultDto } from '@/services/dto/common';

export interface OrganizationUnitDto {
  id: number;
  parentId: number | null;
  code: string;
  displayName: string;
  memberCount: number;
  roleCount: number;
  creationTime?: string;
}

export interface OrganizationUnitUserRoleDto {
  roleId: number;
  roleName: string;
  roleDisplayName: string;
}

export interface OrganizationUnitUserListDto {
  id: number;
  name: string;
  surname: string;
  userName: string;
  emailAddress: string;
  addedTime: string;
  roles?: OrganizationUnitUserRoleDto[];
}

export interface OrganizationUnitRoleListDto {
  id: number;
  displayName: string;
  name: string;
  addedTime: string;
}

export interface NameValueDto {
  name: string;
  value: string;
}

export const organizationUnitService = {
  async getAll(): Promise<OrganizationUnitDto[]> {
    const res = await http.get('api/services/app/OrganizationUnit/GetOrganizationUnits');
    return res.data.result.items;
  },

  async getMyOrganizationUnits(): Promise<OrganizationUnitDto[]> {
    const res = await http.get('api/services/app/OrganizationUnit/GetMyOrganizationUnits');
    return res.data.result.items;
  },

  async create(input: { parentId?: number | null; displayName: string }): Promise<OrganizationUnitDto> {
    const res = await http.post('api/services/app/OrganizationUnit/CreateOrganizationUnit', input);
    return res.data.result;
  },

  async update(input: { id: number; displayName: string }): Promise<OrganizationUnitDto> {
    const res = await http.put('api/services/app/OrganizationUnit/UpdateOrganizationUnit', input);
    return res.data.result;
  },

  async move(input: { id: number; newParentId?: number | null }): Promise<OrganizationUnitDto> {
    const res = await http.post('api/services/app/OrganizationUnit/MoveOrganizationUnit', input);
    return res.data.result;
  },

  async delete(params: EntityDto<number>) {
    const res = await http.delete('api/services/app/OrganizationUnit/DeleteOrganizationUnit', { params });
    return res.data;
  },

  async getUsers(params: {
    id: number;
    keyword?: string;
    skipCount: number;
    maxResultCount: number;
  }): Promise<PagedResultDto<OrganizationUnitUserListDto>> {
    const res = await http.get('api/services/app/OrganizationUnit/GetOrganizationUnitUsers', { params });
    return res.data.result;
  },

  async findUsers(params: {
    organizationUnitId: number;
    filter?: string;
    skipCount: number;
    maxResultCount: number;
  }): Promise<PagedResultDto<NameValueDto>> {
    const res = await http.post('api/services/app/OrganizationUnit/FindUsers', params);
    return res.data.result;
  },

  async addUsers(input: { organizationUnitId: number; userIds: number[]; roleIds?: number[] }) {
    const res = await http.post('api/services/app/OrganizationUnit/AddUsersToOrganizationUnit', input);
    return res.data;
  },

  async setUserRoles(input: { organizationUnitId: number; userId: number; roleIds: number[] }) {
    const res = await http.post('api/services/app/OrganizationUnit/SetUserRolesInOrganizationUnit', input);
    return res.data;
  },

  async removeUser(params: { organizationUnitId: number; userId: number }) {
    const res = await http.delete('api/services/app/OrganizationUnit/RemoveUserFromOrganizationUnit', { params });
    return res.data;
  },

  async getRoles(params: {
    id: number;
    keyword?: string;
    skipCount: number;
    maxResultCount: number;
  }): Promise<PagedResultDto<OrganizationUnitRoleListDto>> {
    const res = await http.get('api/services/app/OrganizationUnit/GetOrganizationUnitRoles', { params });
    return res.data.result;
  },

  async findRoles(params: {
    organizationUnitId: number;
    filter?: string;
    skipCount: number;
    maxResultCount: number;
  }): Promise<PagedResultDto<NameValueDto>> {
    const res = await http.post('api/services/app/OrganizationUnit/FindRoles', params);
    return res.data.result;
  },

  async addRoles(input: { organizationUnitId: number; roleIds: number[] }) {
    const res = await http.post('api/services/app/OrganizationUnit/AddRolesToOrganizationUnit', input);
    return res.data;
  },

  async removeRole(params: { organizationUnitId: number; roleId: number }) {
    const res = await http.delete('api/services/app/OrganizationUnit/RemoveRoleFromOrganizationUnit', { params });
    return res.data;
  },
};
