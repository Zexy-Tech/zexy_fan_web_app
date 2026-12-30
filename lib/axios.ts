import axios from 'axios';
import { ENV } from '@/constants/env';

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
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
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

/** Shared by every request that gets a 401: refreshing rotates the refresh token, so a second call would fail. */
let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  // Plain axios, so a 401 here doesn't come back through the interceptor
  const response = await axios.post(`${ENV.API_BASE_URL}/api/v1/auth/token/refresh`, {
    refresh_token: localStorage.getItem('refresh_token'),
    session_token: localStorage.getItem('session_token'),
  }, { timeout: 15000 });
  const { access_token, refresh_token } = response.data.data ?? response.data;
  localStorage.setItem('auth_token', access_token);
  localStorage.setItem('refresh_token', refresh_token);
  return access_token;
}

function endSession() {
  ['auth_token', 'refresh_token', 'session_token', 'auth_user'].forEach((k) => localStorage.removeItem(k));
  window.dispatchEvent(new CustomEvent('session-expired'));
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
      (originalRequest?.url?.includes('/api/v1/common/profile') && originalRequest?.method?.toLowerCase() === 'delete');

    if (isAuthOrDeleteEndpoint) {
      return Promise.reject(error);
    }

    // Other 403s ("subscribe to see this") are ordinary answers, not the end of the session
    const deactivated = status === 403 && String(error.response?.data?.message ?? '').startsWith('AUTH_005');
    if (deactivated) endSession();

    if (status === 401) {
      if (originalRequest._retry || !localStorage.getItem('refresh_token') || !localStorage.getItem('session_token')) {
        endSession();
        return Promise.reject(error);
      }
      originalRequest._retry = true;
      try {
        refreshing ??= refreshAccessToken().finally(() => { refreshing = null; });
        await refreshing;
      } catch (refreshError) {
        // Only a refusal by the server ends the session; offline or a 5xx must not log anyone out
        const refused = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;
        if (refused && refused < 500 && refused !== 429) endSession();
        return Promise.reject(refreshError);
      }
      return apiClient(originalRequest); // the request interceptor adds the new token
    }

    return Promise.reject(error);
  }
);
