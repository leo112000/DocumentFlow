import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from '@/App';
import '@/index.css';
import AppConsts from '@/lib/appconst';
import { deepExtend, getAbp, setDefaultLocalizationCookie } from '@/lib/abpUtility';
import { abpUserConfigurationService } from '@/services/abpServices';

setDefaultLocalizationCookie();

async function trySilentRefreshOnBootstrap(): Promise<boolean> {
  try {
    const abp = getAbp();
    const tenantId = abp?.multiTenancy?.getTenantIdCookie?.();
    const baseUrl = (AppConsts.remoteServiceBaseUrl || '').replace(/\/+$/, '');
    const { data } = await axios.post(
      `${baseUrl}/api/TokenAuth/RefreshToken`,
      {},
      {
        withCredentials: true,
        headers: tenantId !== null && tenantId !== undefined ? { 'Abp-TenantId': tenantId } : undefined,
      }
    );

    const res = data?.result;
    if (res?.accessToken) {
      abp.auth.setToken(res.accessToken);
      if (res.encryptedAccessToken) {
        abp?.utils?.setCookieValue?.(
          AppConsts.authorization.encryptedAuthTokenName,
          res.encryptedAccessToken,
          undefined,
          abp.appPath
        );
      }
      return true;
    }
  } catch {
    // Chưa đăng nhập hoặc Refresh Token đã hết hạn/bị thu hồi -> bỏ qua để về trang login
  }
  return false;
}

async function bootstrap() {
  try {
    let config = await abpUserConfigurationService.getAll();
    const abp = getAbp();

    // Nếu Access Token đã hết hạn (hoặc cookie bị xóa), thử silent refresh qua HttpOnly cookie trước khi render App
    if (!config?.session?.userId) {
      const refreshed = await trySilentRefreshOnBootstrap();
      if (refreshed) {
        config = await abpUserConfigurationService.getAll();
      }
    }

    if (abp && config) {
      deepExtend(abp, config);
    }
  } catch (err) {
    console.error('Failed to load AbpUserConfiguration:', err);
  }

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

bootstrap();
