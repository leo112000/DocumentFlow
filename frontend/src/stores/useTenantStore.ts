import { create } from 'zustand';
import type { PagedResultDto } from '@/services/dto/common';
import {
  type CreateTenantInput,
  type TenantDto,
  type UpdateTenantInput,
  tenantService,
} from '@/services/abpServices';

interface TenantState {
  tenants: PagedResultDto<TenantDto>;
  loading: boolean;
  fetchTenants: (params: { skipCount: number; maxResultCount: number; keyword?: string }) => Promise<void>;
  getTenant: (id: number) => Promise<TenantDto>;
  createTenant: (input: CreateTenantInput) => Promise<void>;
  updateTenant: (input: UpdateTenantInput) => Promise<void>;
  deleteTenant: (id: number) => Promise<void>;
}

export const useTenantStore = create<TenantState>((set) => ({
  tenants: { totalCount: 0, items: [] },
  loading: false,

  fetchTenants: async (params) => {
    set({ loading: true });
    try {
      const tenants = await tenantService.getAll(params);
      set({ tenants });
    } finally {
      set({ loading: false });
    }
  },

  getTenant: async (id) => {
    return tenantService.get({ id });
  },

  createTenant: async (input) => {
    await tenantService.create(input);
  },

  updateTenant: async (input) => {
    await tenantService.update(input);
  },

  deleteTenant: async (id) => {
    await tenantService.delete({ id });
    set((state) => ({
      tenants: {
        totalCount: Math.max(0, state.tenants.totalCount - 1),
        items: state.tenants.items.filter((t) => t.id !== id),
      },
    }));
  },
}));
