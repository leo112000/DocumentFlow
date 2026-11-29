import http from '@/services/httpService';
import { TenantAvailabilityState } from '@/lib/enum';
import type { EntityDto, PagedFilterAndSortedRequest, PagedResultDto } from '@/services/dto/common';

// --- TokenAuth ---
export interface AuthenticateModel {
  userNameOrEmailAddress: string;
  password: string;
  rememberClient: boolean;
}

export interface AuthenticateResultModel {
  accessToken: string;
  encryptedAccessToken: string;
  expireInSeconds: number;
  userId: number;
  refreshToken?: string;
  refreshTokenExpireDate?: string;
}

export const tokenAuthService = {
  async authenticate(input: AuthenticateModel): Promise<AuthenticateResultModel> {
    const res = await http.post('/api/TokenAuth/Authenticate', input);
    return res.data.result;
  },
  async refreshToken(input?: { refreshToken?: string }): Promise<AuthenticateResultModel> {
    const res = await http.post('/api/TokenAuth/RefreshToken', input || {});
    return res.data.result;
  },
  async logOut(): Promise<void> {
    await http.post('/api/TokenAuth/LogOut');
  },
  async revokeSessions(userId?: number): Promise<void> {
    await http.post('/api/TokenAuth/RevokeSessions', userId ? { userId } : {});
  },
};

// --- AbpUserConfiguration ---
export const abpUserConfigurationService = {
  async getAll() {
    const res = await http.get('/AbpUserConfiguration/GetAll');
    return res.data.result;
  },
};

// --- Session ---
export interface UserLoginInfoDto {
  id: number;
  name: string;
  surname: string;
  userName: string;
  emailAddress: string;
}

export interface TenantLoginInfoDto {
  id: number;
  tenancyName: string;
  name: string;
}

export interface ApplicationInfoDto {
  version: string;
  releaseDate: string;
  features: Record<string, boolean>;
}

export interface GetCurrentLoginInformationsOutput {
  application: ApplicationInfoDto;
  user: UserLoginInfoDto | null;
  tenant: TenantLoginInfoDto | null;
}

export const sessionService = {
  async getCurrentLoginInformations(): Promise<GetCurrentLoginInformationsOutput> {
    const res = await http.get('api/services/app/Session/GetCurrentLoginInformations');
    return res.data.result;
  },
};

// --- Account ---
export interface IsTenantAvailableOutput {
  state: TenantAvailabilityState;
  tenantId: number | null;
}

export const accountService = {
  async isTenantAvailable(tenancyName: string): Promise<IsTenantAvailableOutput> {
    const res = await http.post('api/services/app/Account/IsTenantAvailable', { tenancyName });
    return res.data.result;
  },
};

// --- Users ---
export interface UserDto {
  id: number;
  userName: string;
  name: string;
  surname: string;
  emailAddress: string;
  isActive: boolean;
  fullName: string;
  lastLoginTime?: string;
  creationTime?: string;
  roleNames: string[];
}

export interface CreateOrUpdateUserInput {
  id?: number;
  userName: string;
  name: string;
  surname: string;
  emailAddress: string;
  isActive: boolean;
  roleNames: string[];
  password?: string;
}

export interface RoleOptionDto {
  id: number;
  name: string;
  displayName: string;
  normalizedName: string;
  description?: string;
}

export const userService = {
  async getAll(params: PagedFilterAndSortedRequest & { isActive?: boolean }): Promise<PagedResultDto<UserDto>> {
    const res = await http.get('api/services/app/User/GetAll', { params });
    return res.data.result;
  },
  async get(params: EntityDto): Promise<CreateOrUpdateUserInput> {
    const res = await http.get('api/services/app/User/Get', { params });
    return res.data.result;
  },
  async create(input: CreateOrUpdateUserInput): Promise<UserDto> {
    const res = await http.post('api/services/app/User/Create', input);
    return res.data.result;
  },
  async update(input: CreateOrUpdateUserInput): Promise<UserDto> {
    const res = await http.put('api/services/app/User/Update', input);
    return res.data.result;
  },
  async delete(params: EntityDto) {
    const res = await http.delete('api/services/app/User/Delete', { params });
    return res.data;
  },
  async getRoles(): Promise<RoleOptionDto[]> {
    const res = await http.get('api/services/app/User/GetRoles');
    return res.data.result.items;
  },
  async changeLanguage(languageName: string) {
    const res = await http.post('api/services/app/User/ChangeLanguage', { languageName });
    return res.data;
  },
  async changePassword(input: { currentPassword: string; newPassword: string }): Promise<boolean> {
    const res = await http.post('api/services/app/User/ChangePassword', input);
    return res.data.result;
  },
  async resetPassword(input: { adminPassword: string; userId: number; newPassword: string }): Promise<boolean> {
    const res = await http.post('api/services/app/User/ResetPassword', input);
    return res.data.result;
  },
  async activate(id: number): Promise<void> {
    await http.post('api/services/app/User/Activate', { id });
  },
  async deActivate(id: number): Promise<void> {
    await http.post('api/services/app/User/DeActivate', { id });
  },
};

// --- Roles ---
export interface RoleDto {
  id: number;
  name: string;
  displayName: string;
  normalizedName: string;
  description: string;
  grantedPermissions: string[];
}

export interface PermissionDto {
  name: string;
  displayName: string;
  description?: string;
}

export interface GetRoleForEditOutput {
  role: {
    id: number;
    name: string;
    displayName: string;
    description?: string;
    isStatic: boolean;
  };
  permissions: PermissionDto[];
  grantedPermissionNames: string[];
}

export interface CreateOrUpdateRoleInput {
  id?: number;
  name: string;
  displayName: string;
  description?: string;
  grantedPermissions: string[];
}

export const roleService = {
  async getAll(params: PagedFilterAndSortedRequest): Promise<PagedResultDto<RoleDto>> {
    const res = await http.get('api/services/app/Role/GetAll', { params });
    return res.data.result;
  },
  async getAllPermissions(): Promise<PermissionDto[]> {
    const res = await http.get('api/services/app/Role/GetAllPermissions');
    return res.data.result.items;
  },
  async getRoleForEdit(params: EntityDto): Promise<GetRoleForEditOutput> {
    const res = await http.get('api/services/app/Role/GetRoleForEdit', { params });
    return res.data.result;
  },
  async create(input: CreateOrUpdateRoleInput): Promise<RoleDto> {
    const res = await http.post('api/services/app/Role/Create', input);
    return res.data.result;
  },
  async update(input: CreateOrUpdateRoleInput): Promise<RoleDto> {
    const res = await http.put('api/services/app/Role/Update', input);
    return res.data.result;
  },
  async delete(params: EntityDto) {
    const res = await http.delete('api/services/app/Role/Delete', { params });
    return res.data;
  },
};

// --- Tenants ---
export interface TenantDto {
  id: number;
  tenancyName: string;
  name: string;
  isActive: boolean;
}

export interface CreateTenantInput {
  tenancyName: string;
  name: string;
  adminEmailAddress: string;
  connectionString?: string;
  isActive: boolean;
}

export interface UpdateTenantInput {
  id: number;
  tenancyName: string;
  name: string;
  isActive: boolean;
}

export const tenantService = {
  async getAll(params: PagedFilterAndSortedRequest & { isActive?: boolean }): Promise<PagedResultDto<TenantDto>> {
    const res = await http.get('api/services/app/Tenant/GetAll', { params });
    return res.data.result;
  },
  async get(params: EntityDto): Promise<TenantDto> {
    const res = await http.get('api/services/app/Tenant/Get', { params });
    return res.data.result;
  },
  async create(input: CreateTenantInput): Promise<TenantDto> {
    const res = await http.post('api/services/app/Tenant/Create', input);
    return res.data.result;
  },
  async update(input: UpdateTenantInput): Promise<TenantDto> {
    const res = await http.put('api/services/app/Tenant/Update', input);
    return res.data.result;
  },
  async delete(params: EntityDto) {
    const res = await http.delete('api/services/app/Tenant/Delete', { params });
    return res.data;
  },
};
