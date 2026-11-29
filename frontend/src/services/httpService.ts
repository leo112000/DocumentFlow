import axios, { type InternalAxiosRequestConfig } from 'axios';
import qs from 'qs';
import { Modal } from 'antd';
import AppConsts from '@/lib/appconst';
import { getAbp, L } from '@/lib/abpUtility';

const http = axios.create({
  baseURL: AppConsts.remoteServiceBaseUrl,
  timeout: 30000,
  withCredentials: true,
  paramsSerializer: (params) => qs.stringify(params, { encode: false }),
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

http.interceptors.request.use(
  (config) => {
    const abp = getAbp();
    const token = abp?.auth?.getToken?.();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    const culture = abp?.utils?.getCookieValue?.('Abp.Localization.CultureName');
    if (culture) {
      config.headers['.AspNetCore.Culture'] = culture;
    }

    const tenantId = abp?.multiTenancy?.getTenantIdCookie?.();
    if (tenantId !== null && tenantId !== undefined) {
      config.headers['Abp-TenantId'] = tenantId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    // P2 Security: Cơ chế Silent Refresh Token khi Access Token hết hạn (HTTP 401)
    if (error?.response?.status === 401 && originalRequest) {
      const isAuthEndpoint = originalRequest.url?.includes('/api/TokenAuth/');

      if (originalRequest._retry || isAuthEndpoint) {
        // Đã retry hoặc chính request login/refresh bị 401 -> logout ngay
        const abp = getAbp();
        abp?.auth?.clearToken?.();
        localStorage.clear();
        sessionStorage.clear();
        if (window.location.pathname !== '/user/login') {
          window.location.href = '/user/login';
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Đang có một request refresh token diễn ra -> xếp hàng chờ token mới
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            if (originalRequest.headers) {
              originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
            }
            return http(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const abp = getAbp();
      const tenantId = abp?.multiTenancy?.getTenantIdCookie?.();
      const baseUrl = (AppConsts.remoteServiceBaseUrl || '').replace(/\/+$/, '');

      try {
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

          processQueue(null, res.accessToken);

          if (originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${res.accessToken}`;
          }
          return http(originalRequest);
        } else {
          throw new Error('Refresh token trả về không hợp lệ');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        const abp = getAbp();
        abp?.auth?.clearToken?.();
        localStorage.clear();
        sessionStorage.clear();
        if (window.location.pathname !== '/user/login') {
          window.location.href = '/user/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    const err = error?.response?.data?.error;
    if (err?.message && err?.details) {
      Modal.error({
        title: err.message,
        content: err.details,
      });
    } else if (err?.message) {
      Modal.error({
        title: L('Error') || 'Error',
        content: err.message,
      });
    } else if (!error?.response) {
      Modal.error({
        title: 'Network Error',
        content: L('UnknownError') || 'Unable to connect to the server.',
      });
    }
    return Promise.reject(error);
  }
);

export default http;
