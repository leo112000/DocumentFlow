import axios from 'axios';
import qs from 'qs';
import { Modal } from 'antd';
import AppConsts from '@/lib/appconst';
import { getAbp, L } from '@/lib/abpUtility';

const http = axios.create({
  baseURL: AppConsts.remoteServiceBaseUrl,
  timeout: 30000,
  paramsSerializer: (params) => qs.stringify(params, { encode: false }),
});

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
      config.headers['Abp.TenantId'] = tenantId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

http.interceptors.response.use(
  (response) => response,
  (error) => {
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
