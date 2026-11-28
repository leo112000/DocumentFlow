import { create } from 'zustand';
import type { PagedResultDto } from '@/services/dto/common';
import {
  type OrganizationUnitDto,
  type OrganizationUnitRoleListDto,
  type OrganizationUnitUserListDto,
  organizationUnitService,
} from '@/services/organizationUnitService';

interface OrganizationUnitState {
  units: OrganizationUnitDto[];
  selectedUnitId: number | null;
  loadingTree: boolean;

  members: PagedResultDto<OrganizationUnitUserListDto>;
  loadingMembers: boolean;

  ouRoles: PagedResultDto<OrganizationUnitRoleListDto>;
  loadingRoles: boolean;

  setSelectedUnitId: (id: number | null) => void;
  fetchUnits: () => Promise<void>;
  createUnit: (input: { parentId?: number | null; displayName: string }) => Promise<OrganizationUnitDto>;
  updateUnit: (input: { id: number; displayName: string }) => Promise<void>;
  moveUnit: (input: { id: number; newParentId?: number | null }) => Promise<void>;
  deleteUnit: (id: number) => Promise<void>;

  fetchMembers: (params: { id: number; keyword?: string; skipCount: number; maxResultCount: number }) => Promise<void>;
  addMembers: (organizationUnitId: number, userIds: number[], roleIds?: number[]) => Promise<void>;
  setUserRoles: (organizationUnitId: number, userId: number, roleIds: number[]) => Promise<void>;
  removeMember: (organizationUnitId: number, userId: number) => Promise<void>;

  fetchOuRoles: (params: { id: number; keyword?: string; skipCount: number; maxResultCount: number }) => Promise<void>;
  addOuRoles: (organizationUnitId: number, roleIds: number[]) => Promise<void>;
  removeOuRole: (organizationUnitId: number, roleId: number) => Promise<void>;
}

export const useOrganizationUnitStore = create<OrganizationUnitState>((set, get) => ({
  units: [],
  selectedUnitId: null,
  loadingTree: false,

  members: { totalCount: 0, items: [] },
  loadingMembers: false,

  ouRoles: { totalCount: 0, items: [] },
  loadingRoles: false,

  setSelectedUnitId: (id) => set({ selectedUnitId: id }),

  fetchUnits: async () => {
    set({ loadingTree: true });
    try {
      const units = await organizationUnitService.getAll();
      set((state) => ({
        units,
        selectedUnitId:
          state.selectedUnitId && units.some((u) => u.id === state.selectedUnitId)
            ? state.selectedUnitId
            : units[0]?.id ?? null,
      }));
    } finally {
      set({ loadingTree: false });
    }
  },

  createUnit: async (input) => {
    const created = await organizationUnitService.create(input);
    await get().fetchUnits();
    set({ selectedUnitId: created.id });
    return created;
  },

  updateUnit: async (input) => {
    await organizationUnitService.update(input);
    await get().fetchUnits();
  },

  moveUnit: async (input) => {
    await organizationUnitService.move(input);
    await get().fetchUnits();
  },

  deleteUnit: async (id) => {
    await organizationUnitService.delete({ id });
    if (get().selectedUnitId === id) {
      set({ selectedUnitId: null, members: { totalCount: 0, items: [] }, ouRoles: { totalCount: 0, items: [] } });
    }
    await get().fetchUnits();
  },

  fetchMembers: async (params) => {
    set({ loadingMembers: true });
    try {
      const members = await organizationUnitService.getUsers(params);
      set({ members });
    } finally {
      set({ loadingMembers: false });
    }
  },

  addMembers: async (organizationUnitId, userIds, roleIds) => {
    await organizationUnitService.addUsers({ organizationUnitId, userIds, roleIds });
    await get().fetchUnits();
  },

  setUserRoles: async (organizationUnitId, userId, roleIds) => {
    await organizationUnitService.setUserRoles({ organizationUnitId, userId, roleIds });
  },

  removeMember: async (organizationUnitId, userId) => {
    await organizationUnitService.removeUser({ organizationUnitId, userId });
    await get().fetchUnits();
  },

  fetchOuRoles: async (params) => {
    set({ loadingRoles: true });
    try {
      const ouRoles = await organizationUnitService.getRoles(params);
      set({ ouRoles });
    } finally {
      set({ loadingRoles: false });
    }
  },

  addOuRoles: async (organizationUnitId, roleIds) => {
    await organizationUnitService.addRoles({ organizationUnitId, roleIds });
    await get().fetchUnits();
  },

  removeOuRole: async (organizationUnitId, roleId) => {
    await organizationUnitService.removeRole({ organizationUnitId, roleId });
    await get().fetchUnits();
  },
}));
