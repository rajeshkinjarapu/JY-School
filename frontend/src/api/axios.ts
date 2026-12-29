import axios from 'axios';
import { cacheSchoolSettingsBranding } from '../config/branding';

export const getApiUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL
    ? String(import.meta.env.VITE_API_URL).replace(/\/+$/, '')
    : '';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const port = window.location.port;
    const protocol = window.location.protocol;
    // On HTTPS domains (like https://royalkuberaa.online), never call insecure http:// VITE_API_URL (causes Mixed Content Network Error)
    if (protocol === 'https:') {
      if (envUrl.startsWith('https://')) {
        return envUrl;
      }
      return '';
    }
    if (port === '19997') {
      return `${protocol}//${host}:19996`;
    }
    if (port === '19999') {
      return `${protocol}//${host}:19998`;
    }
    if (envUrl) {
      return envUrl;
    }
    if (host.includes('vercel.app') || host.includes('duckdns.org')) {
      return '';
    }
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:5000';
    }
    return '';
  }
  return envUrl;
};

const API_URL = getApiUrl();

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds for mobile network reliability
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': '69420',
  },
});

const unwrapResponseData = (payload: any) => {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.success !== undefined) {
    const data = payload.data;
    if (payload.pagination && Array.isArray(data)) {
      Object.defineProperty(data, 'meta', { value: payload.pagination, enumerable: false });
      Object.defineProperty(data, 'data', { value: data, enumerable: false });
    } else if (payload.pagination) {
      data.meta = payload.pagination;
      data.data = data;
    }
    return data;
  }
  return payload;
};

api.interceptors.request.use(
  (config) => {
    const reqUrl = String(config.url || '');
    const queryCode =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('schoolCode') || ''
        : '';
    const isOnPublicSite =
      typeof window !== 'undefined' &&
      (/^\/site(?:\/|$)/i.test(window.location.pathname) ||
        (Boolean(queryCode.trim()) &&
          /^\/(?:admissions\/)?apply(?:\/|$)|^\/talent-test/i.test(window.location.pathname)));

    const isPublicSiteEndpoint =
      reqUrl.includes('/api/website/data') ||
      reqUrl.includes('/api/website/public') ||
      reqUrl.includes('/api/admissions/apply') ||
      reqUrl.includes('/api/admissions/public') ||
      reqUrl.includes('/api/talent-test/public');

    const isPublicAuthCall =
      reqUrl.includes('/api/auth/login') ||
      reqUrl.includes('/api/auth/refresh') ||
      reqUrl.includes('/api/auth/forgot-password') ||
      reqUrl.includes('/api/auth/reset-password') ||
      reqUrl.includes('/api/saas/tenant-info') ||
      reqUrl.includes('/api/saas/tenant-by-host') ||
      reqUrl.includes('/api/certificates/verify') ||
      (isOnPublicSite && isPublicSiteEndpoint);

    const token = localStorage.getItem('accessToken');
    if (token && !isPublicAuthCall) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (typeof window !== 'undefined') {
      const pathMatch = window.location.pathname.match(/^\/(?:s|site)\/([^/?#]+)/i);
      const slug = pathMatch?.[1]
        ? decodeURIComponent(pathMatch[1]).toUpperCase()
        : queryCode.trim().toUpperCase();
      if (slug && !config.headers['X-Tenant-Code']) {
        config.headers['X-Tenant-Code'] = slug;
      }
      if (window.location.hostname && !config.headers['X-Tenant-Host']) {
        config.headers['X-Tenant-Host'] = window.location.hostname;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Track if refresh is already in progress to avoid multiple calls
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value: any) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    const unwrappedData = unwrapResponseData(response.data);
    const reqUrl = String(response.config?.url || '');
    if (reqUrl.includes('/api/settings') && !reqUrl.includes('/academic-years') && unwrappedData && typeof unwrappedData === 'object') {
      cacheSchoolSettingsBranding(unwrappedData);
    }
    return { ...response, data: unwrappedData };
  },
  async (error) => {
    const originalRequest = error.config;

    // If 401 and not already retrying (skip refresh attempt on login/refresh calls themselves)
    const reqUrl = String(originalRequest?.url || '');
    const isAuthAttempt = reqUrl.includes('/api/auth/login') || reqUrl.includes('/api/auth/refresh');
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthAttempt) {
      // If no token at all → go to login (fresh session)
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        const publicAuthRoutes = ['/login', '/s/', '/saas-login', '/forgot-password', '/reset-password', '/verify/'];
        if (!publicAuthRoutes.some(r => window.location.pathname.startsWith(r))) {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue this request until token is refreshed
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }).catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = res.data.data;

        localStorage.setItem('accessToken', accessToken);
        if (newRefreshToken) localStorage.setItem('refreshToken', newRefreshToken);

        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);
        return api(originalRequest);
      } catch (refreshError) {
        // ⚠️ Refresh failed — DO NOT auto-logout
        // User stays on page, they will logout manually
        processQueue(refreshError, null);
        // Only clear tokens if server explicitly says token is invalid (not network errors)
        const status = (refreshError as any)?.response?.status;
        if (status === 401 || status === 403) {
          // Token is truly invalid/expired — must re-login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          const publicAuthRoutes = ['/login', '/s/', '/saas-login', '/forgot-password', '/reset-password', '/verify/'];
          if (!publicAuthRoutes.some(r => window.location.pathname.startsWith(r))) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    const rawData = error.response?.data;
    if (
      error.response?.status === 403 &&
      (rawData?.code === 'TENANT_SUSPENDED' || rawData?.code === 'TENANT_EXPIRED')
    ) {
      let fallbackCode = rawData?.schoolCode || '';
      if (!fallbackCode) {
        try {
          const parsedUser = JSON.parse(localStorage.getItem('user') || 'null');
          fallbackCode = parsedUser?.tenant?.schoolCode || '';
        } catch {}
      }
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      localStorage.removeItem('tenant_branding');
      localStorage.removeItem('saas_portal_mode');
      if (rawData?.message) {
        try {
          sessionStorage.setItem('tenant_lock_notice', String(rawData.message));
        } catch {}
      }
      const publicAuthRoutes = ['/login', '/s/', '/saas-login', '/forgot-password', '/reset-password'];
      if (!publicAuthRoutes.some((r) => window.location.pathname.startsWith(r))) {
        window.location.href = fallbackCode
          ? `/s/${encodeURIComponent(String(fallbackCode).toUpperCase())}`
          : '/login';
      }
    }

    const errorPayload = unwrapResponseData(rawData);
    return Promise.reject({ ...error, response: { ...error.response, data: errorPayload } });
  }
);
export default api;
