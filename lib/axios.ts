import axios from 'axios';
import { ENV } from '@/constants/env';
import { clearSession, getAccessToken, hasLogin, isRefused, refreshAccessToken } from '@/lib/session';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    asGuest?: boolean;
  }
}

// Create axios instance
export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - add auth token
apiClient.interceptors.request.use(
  async (config) => {
    if (typeof window !== 'undefined') {
      let token = getAccessToken();
      // After a page load the token is gone from memory: get a new one before the first request
      if (!token && hasLogin() && !config.url?.includes('/api/v1/auth/google')) {
        token = await refreshAccessToken().catch((error) => {
          if (!isRefused(error)) throw error;
          // The login ended: carry on as a guest, so public pages and shared links still open.
          // Pages that need a login send the visitor there themselves (app/(main)/layout.tsx).
          if (hasLogin()) clearSession();
          config.asGuest = true;
          return null;
        });
      }
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }
    }
    // File uploads: the client-wide JSON Content-Type would make axios serialize FormData to JSON.
    // Drop it so the browser sends multipart/form-data with the correct boundary.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function endSession() {
  clearSession();
  if (window.location.pathname !== '/login') window.location.href = '/login';
}

apiClient.interceptors.response.use(
  (response) => {
    // Handle standard Zexy API wrapper { success: true, data: {}, error: null }
    if (response.data && response.data.success === false) {
        // Handle both new flat format (data.message) and legacy nested format (data.error.message)
        const errorMsg = response.data.message || response.data.error?.message || 'API Error';
        const error = new Error(errorMsg) as Error & { response?: unknown; data?: unknown };
        error.response = response;
        error.data = response.data;
        return Promise.reject(error);
    }
    return response;
  },
  async (error) => {
    if (typeof window === 'undefined') {
      return Promise.reject(error);
    }

    const originalRequest = error.config;
    const status = error.response?.status;

    // Do NOT trigger token refresh or global 401 session wipe for auth verification endpoints or delete profile
    const isAuthOrDeleteEndpoint =
      originalRequest?.url?.includes('/api/v1/auth/google') ||
      originalRequest?.url?.includes('/api/v1/auth/token/refresh') ||
      (originalRequest?.url?.includes('/api/v1/common/profile') && originalRequest?.method?.toLowerCase() === 'delete');

    if (isAuthOrDeleteEndpoint) {
      return Promise.reject(error);
    }

    // Other 403s ("subscribe to see this") are ordinary answers, not the end of the session
    const deactivated = status === 403 && String(error.response?.data?.message ?? '').startsWith('AUTH_005');
    if (deactivated) endSession();

    if (status === 401 && !originalRequest.asGuest) {
      if (originalRequest._retry || !hasLogin()) {
        endSession();
        return Promise.reject(error);
      }
      originalRequest._retry = true;
      try {
        await refreshAccessToken();
      } catch (refreshError) {
        // Only a refusal by the server ends the session; offline or a 5xx must not log anyone out
        if (isRefused(refreshError)) endSession();
        return Promise.reject(refreshError);
      }
      return apiClient(originalRequest); // the request interceptor adds the new token
    }

    return Promise.reject(error);
  }
);
