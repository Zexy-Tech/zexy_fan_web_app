import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/axios';
import { setAccessToken } from '@/lib/session';

let seen: InternalAxiosRequestConfig | undefined;
apiClient.defaults.adapter = async (config) => {
  seen = config;
  return { data: { success: true, data: 'ok' }, status: 200, statusText: 'OK', headers: {}, config };
};

beforeEach(() => { seen = undefined; localStorage.clear(); setAccessToken(null); });

describe('apiClient request interceptor', () => {
  it('attaches the access token', async () => {
    setAccessToken('tok123');
    await apiClient.get('/api/v1/users/me');
    expect(seen?.headers.get('Authorization')).toBe('Bearer tok123');
  });
  it('JSON bodies keep the JSON content type', async () => {
    await apiClient.put('/api/v1/common/profile', { name: 'A' });
    expect(String(seen?.headers.get('Content-Type'))).toContain('application/json');
  });
  it('FormData uploads drop the JSON content type so the browser sets the multipart boundary', async () => {
    const fd = new FormData();
    fd.append('file', new Blob(['x'], { type: 'image/png' }), 'a.png');
    await apiClient.post('/api/v1/common/profile/avatar', fd);
    expect(seen?.data).toBeInstanceOf(FormData);
    expect(String(seen?.headers.get('Content-Type') ?? '')).not.toContain('application/json');
  });
  it('rejects wrapped API errors ({ success: false })', async () => {
    apiClient.defaults.adapter = async (config) => ({
      data: { success: false, message: 'USER_404 - 404 - Not found' }, status: 200, statusText: 'OK', headers: {}, config,
    });
    await expect(apiClient.get('/x')).rejects.toThrow('USER_404 - 404 - Not found');
  });
});

describe('apiClient session handling', () => {
  const fail = (config: InternalAxiosRequestConfig, status: number, message = '') =>
    Promise.reject(new AxiosError('x', undefined, config, undefined, {
      data: { success: false, message }, status, statusText: '', headers: {}, config,
    }));
  const login = () => { localStorage.setItem('auth_user', '{}'); setAccessToken('old'); };
  const loggedIn = () => localStorage.getItem('auth_user') !== null;

  beforeEach(() => { window.history.pushState({}, '', '/login'); login(); });
  afterEach(() => vi.restoreAllMocks());

  it('a 403 on one screen keeps the session; a deactivated account ends it', async () => {
    apiClient.defaults.adapter = (c) => fail(c, 403, 'LIVE_003 - 403 - Subscribers only');
    await expect(apiClient.get('/x')).rejects.toBeTruthy();
    expect(loggedIn()).toBe(true);
    apiClient.defaults.adapter = (c) => fail(c, 403, 'AUTH_005 - 403 - Account deactivated');
    await expect(apiClient.get('/x')).rejects.toBeTruthy();
    expect(loggedIn()).toBe(false);
  });

  it('parallel 401s share one refresh and are retried with the new token', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { access_token: 'new' } } });
    apiClient.defaults.adapter = async (config) =>
      config.headers.get('Authorization') === 'Bearer new'
        ? { data: { success: true, data: 'ok' }, status: 200, statusText: 'OK', headers: {}, config }
        : fail(config, 401);
    const all = await Promise.all([apiClient.get('/a'), apiClient.get('/b'), apiClient.get('/c')]);
    expect(all.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('losing the network during a refresh does not log out; a refused refresh does', async () => {
    apiClient.defaults.adapter = (c) => fail(c, 401);
    const post = vi.spyOn(axios, 'post').mockRejectedValue(new AxiosError('Network Error'));
    await expect(apiClient.get('/x')).rejects.toBeTruthy();
    expect(loggedIn()).toBe(true);
    post.mockImplementation(() => fail({} as InternalAxiosRequestConfig, 401));
    await expect(apiClient.get('/x')).rejects.toBeTruthy();
    expect(loggedIn()).toBe(false);
  });

  it('a request that is still 401 after a refresh gives up instead of looping', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { access_token: 'new' } } });
    apiClient.defaults.adapter = (c) => fail(c, 401);
    await expect(apiClient.get('/x')).rejects.toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
    expect(loggedIn()).toBe(false);
  });

  it('after a reload the first request gets a token through the cookie and moves an old login into it', async () => {
    setAccessToken(null);
    localStorage.setItem('refresh_token', 'r');
    localStorage.setItem('session_token', 's');
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { access_token: 'new' } } });
    apiClient.defaults.adapter = async (config) => { seen = config; return { data: {}, status: 200, statusText: '', headers: {}, config }; };
    await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);
    expect(seen?.headers.get('Authorization')).toBe('Bearer new');
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0].slice(1)).toMatchObject([{ app: 'fan', refresh_token: 'r', session_token: 's' }, { withCredentials: true }]);
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });

  it('a login that ended opens public pages as a guest', async () => {
    setAccessToken(null);
    vi.spyOn(axios, 'post').mockImplementation(() => fail({} as InternalAxiosRequestConfig, 401));
    apiClient.defaults.adapter = async (config) => { seen = config; return { data: {}, status: 200, statusText: '', headers: {}, config }; };
    await apiClient.get('/api/v1/fan/creators/a');
    expect(seen?.headers.get('Authorization')).toBeFalsy();
    expect(loggedIn()).toBe(false);
    // The page's own requests for the old login fail quietly instead of sending the visitor to /login
    const onEnd = vi.fn();
    localStorage.setItem('auth_user', '{}');
    window.addEventListener('session-expired', onEnd);
    apiClient.defaults.adapter = (c) => fail(c, 401);
    await Promise.allSettled([apiClient.get('/a'), apiClient.get('/b')]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    window.removeEventListener('session-expired', onEnd);
  });
});
