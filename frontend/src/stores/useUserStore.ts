import { create } from 'zustand';
import type { PagedResultDto } from '@/services/dto/common';
import {
  type CreateOrUpdateUserInput,
  type RoleOptionDto,
  type UserDto,
  userService,
} from '@/services/abpServices';

interface UserState {
  users: PagedResultDto<UserDto>;
  roles: RoleOptionDto[];
  loading: boolean;
  fetchUsers: (params: { skipCount: number; maxResultCount: number; keyword?: string }) => Promise<void>;
  fetchRoles: () => Promise<void>;
  getUser: (id: number) => Promise<CreateOrUpdateUserInput>;
  createUser: (input: CreateOrUpdateUserInput) => Promise<void>;
  updateUser: (input: CreateOrUpdateUserInput) => Promise<void>;
  deleteUser: (id: number) => Promise<void>;
  toggleUserActive: (id: number, active: boolean) => Promise<void>;
}

export const useUserStore = create<UserState>((set) => ({
  users: { totalCount: 0, items: [] },
  roles: [],
  loading: false,

  fetchUsers: async (params) => {
    set({ loading: true });
    try {
      const users = await userService.getAll(params);
      set({ users });
    } finally {
      set({ loading: false });
    }
  },

  fetchRoles: async () => {
    const roles = await userService.getRoles();
    set({ roles });
  },

  getUser: async (id) => {
    return userService.get({ id });
  },

  createUser: async (input) => {
    await userService.create(input);
  },

  updateUser: async (input) => {
    await userService.update(input);
  },

  deleteUser: async (id) => {
    await userService.delete({ id });
    set((state) => ({
      users: {
        totalCount: Math.max(0, state.users.totalCount - 1),
        items: state.users.items.filter((u) => u.id !== id),
      },
    }));
  },

  toggleUserActive: async (id, active) => {
    if (active) {
      await userService.activate(id);
    } else {
      await userService.deActivate(id);
    }
    set((state) => ({
      users: {
        ...state.users,
        items: state.users.items.map((u) => (u.id === id ? { ...u, isActive: active } : u)),
      },
    }));
  },
}));
