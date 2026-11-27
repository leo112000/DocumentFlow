import { create } from 'zustand';
import type { PagedResultDto } from '@/services/dto/common';
import {
  type CreateOrUpdateRoleInput,
  type GetRoleForEditOutput,
  type PermissionDto,
  type RoleDto,
  roleService,
} from '@/services/abpServices';

interface RoleState {
  roles: PagedResultDto<RoleDto>;
  allPermissions: PermissionDto[];
  loading: boolean;
  fetchRoles: (params: { skipCount: number; maxResultCount: number; keyword?: string }) => Promise<void>;
  fetchAllPermissions: () => Promise<void>;
  getRoleForEdit: (id: number) => Promise<GetRoleForEditOutput>;
  createRole: (input: CreateOrUpdateRoleInput) => Promise<void>;
  updateRole: (input: CreateOrUpdateRoleInput) => Promise<void>;
  deleteRole: (id: number) => Promise<void>;
}

export const useRoleStore = create<RoleState>((set) => ({
  roles: { totalCount: 0, items: [] },
  allPermissions: [],
  loading: false,

  fetchRoles: async (params) => {
    set({ loading: true });
    try {
      const roles = await roleService.getAll(params);
      set({ roles });
    } finally {
      set({ loading: false });
    }
  },

  fetchAllPermissions: async () => {
    const allPermissions = await roleService.getAllPermissions();
    set({ allPermissions });
  },

  getRoleForEdit: async (id) => {
    return roleService.getRoleForEdit({ id });
  },

  createRole: async (input) => {
    await roleService.create(input);
  },

  updateRole: async (input) => {
    await roleService.update(input);
  },

  deleteRole: async (id) => {
    await roleService.delete({ id });
    set((state) => ({
      roles: {
        totalCount: Math.max(0, state.roles.totalCount - 1),
        items: state.roles.items.filter((r) => r.id !== id),
      },
    }));
  },
}));
