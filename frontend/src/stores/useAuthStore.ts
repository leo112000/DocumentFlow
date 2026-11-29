import { create } from 'zustand';
import AppConsts from '@/lib/appconst';
import { TenantAvailabilityState } from '@/lib/enum';
import { getAbp } from '@/lib/abpUtility';
import { accountService, tokenAuthService } from '@/services/abpServices';

interface AuthState {
  loading: boolean;
  login: (username: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => void;
  revokeAllSessions: () => Promise<void>;
  changeTenant: (tenancyName?: string) => Promise<{ ok: boolean; message?: string }>;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set) => ({
  loading: false,

  isAuthenticated: () => {
    const abp = getAbp();
    return Boolean(abp?.session?.userId);
  },

  login: async (username, password, rememberMe) => {
    set({ loading: true });
    try {
      const result = await tokenAuthService.authenticate({
        userNameOrEmailAddress: username,
        password,
        rememberClient: rememberMe,
      });
      const abp = getAbp();
      const expireDate = rememberMe ? new Date(Date.now() + 1000 * result.expireInSeconds) : undefined;
      abp.auth.setToken(result.accessToken, expireDate);
      abp.utils.setCookieValue(
        AppConsts.authorization.encryptedAuthTokenName,
        result.encryptedAccessToken,
        expireDate,
        abp.appPath
      );
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    tokenAuthService.logOut().catch(() => {});
    localStorage.clear();
    sessionStorage.clear();
    const abp = getAbp();
    abp?.auth?.clearToken?.();
    window.location.href = '/user/login';
  },

  revokeAllSessions: async () => {
    try {
      await tokenAuthService.revokeSessions();
    } finally {
      localStorage.clear();
      sessionStorage.clear();
      const abp = getAbp();
      abp?.auth?.clearToken?.();
      window.location.href = '/user/login';
    }
  },

  changeTenant: async (tenancyName) => {
    const abp = getAbp();
    if (!tenancyName || !tenancyName.trim()) {
      abp.multiTenancy.setTenantIdCookie(undefined);
      return { ok: true };
    }
    const res = await accountService.isTenantAvailable(tenancyName.trim());
    if (res.state === TenantAvailabilityState.Available && res.tenantId) {
      abp.multiTenancy.setTenantIdCookie(res.tenantId);
      return { ok: true };
    }
    if (res.state === TenantAvailabilityState.InActive) {
      return { ok: false, message: `Tenant "${tenancyName}" is not active.` };
    }
    return { ok: false, message: `Tenant "${tenancyName}" not found.` };
  },
}));
