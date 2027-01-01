import axios from 'axios';
import { ENV } from '@/constants/env';

/**
 * The login, kept out of reach of scripts: the refresh token is in an HttpOnly cookie that only the API sees,
 * and the short-lived access token is in memory only. `auth_user` in localStorage is just the cached profile;
 * its presence means "this browser has a login".
 */
const REFRESH_PATH = '/api/v1/auth/token/refresh';
// Where older versions of this site kept the tokens
const OLD_KEYS = ['auth_token', 'refresh_token', 'session_token'];

let accessToken: string | null = null;
let refreshing: Promise<string> | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => { accessToken = token; };
export const hasLogin = () => typeof window !== 'undefined' && localStorage.getItem('auth_user') !== null;

/** Forget the login in this browser. AuthProvider listens and updates the screen. */
export function clearSession() {
  accessToken = null;
  [...OLD_KEYS, 'auth_user'].forEach((k) => localStorage.removeItem(k));
  window.dispatchEvent(new CustomEvent('session-expired'));
}

/** True if the server refused the login. Offline, 5xx and 429 say nothing about it and must not log anyone out. */
export function isRefused(error: unknown) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return !!status && status < 500 && status !== 429;
}

async function requestToken(): Promise<string> {
  const refresh_token = localStorage.getItem('refresh_token');
  const session_token = localStorage.getItem('session_token');
  // Plain axios, so a 401 here doesn't come back through the apiClient interceptor
  const response = await axios.post(
    `${ENV.API_BASE_URL}${REFRESH_PATH}`,
    { app: 'fan', ...(refresh_token && session_token && { refresh_token, session_token }) }, // moves an old login into the cookie
    { timeout: 15000, withCredentials: true },
  );
  OLD_KEYS.forEach((k) => localStorage.removeItem(k));
  accessToken = (response.data.data ?? response.data).access_token as string;
  return accessToken;
}

/** Each refresh replaces the cookie, so refreshes run one at a time, in this tab and across tabs. */
export function refreshAccessToken(): Promise<string> {
  refreshing ??= (navigator.locks ? navigator.locks.request('zexy-refresh', requestToken).then((token) => token) : requestToken())
    .finally(() => { refreshing = null; });
  return refreshing;
}
