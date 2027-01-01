'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { authService, type User } from '@/services/auth';
import { queryClient } from '@/lib/queryClient';
import { clearSession, setAccessToken } from '@/lib/session';
import { useAppDispatch, useAppSelector } from '@/store';
import { setAuth, clearAuth } from '@/store/slices/authSlice';
import { toUserCode, saveUserCodeToStorage } from '@/lib/userCode';

// ============================================================================
// CONTEXT
// ============================================================================

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, user: User) => void;
  updateUser: (data: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, isLoading } = useAppSelector((state) => state.auth);
  const { push } = useRouter();

  useEffect(() => {
    // Show the cached user at once; the first request gets a fresh access token (lib/axios.ts)
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      if (!parsedUser.user_code && parsedUser.id) {
        parsedUser.user_code = toUserCode(parsedUser.id, parsedUser.role);
        saveUserCodeToStorage(parsedUser.id, parsedUser.user_code);
        localStorage.setItem('auth_user', JSON.stringify(parsedUser));
      }
      dispatch(setAuth(parsedUser));
    } else {
      dispatch(clearAuth());
    }

    const onSessionEnd = () => {
      dispatch(clearAuth());
      queryClient.clear();
    };
    // Logged out in another tab
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'auth_user' && e.newValue === null) {
        setAccessToken(null);
        onSessionEnd();
      }
    };
    window.addEventListener('session-expired', onSessionEnd);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('session-expired', onSessionEnd);
      window.removeEventListener('storage', onStorage);
    };
  }, [dispatch]);

  const saveUser = (newUser: User) => {
    localStorage.setItem('auth_user', JSON.stringify(newUser));
    dispatch(setAuth(newUser));
  };

  const login = (accessToken: string, newUser: User) => {
    const user_code = newUser.user_code || toUserCode(newUser.id, newUser.role);
    saveUserCodeToStorage(newUser.id, user_code);
    setAccessToken(accessToken);
    saveUser({ ...newUser, user_code });
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    saveUser({ ...user, ...data, user_code: user.user_code || toUserCode(user.id, user.role) });
    queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
  };

  const logout = () => {
    clearSession();
    push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}

// ============================================================================
// HOOKS
// ============================================================================

export function useDeleteAccount() {
  return useMutation({
    mutationFn: () => authService.deleteAccount(),
  });
}

export function useLogout() {
  const { logout } = useAuthContext();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      logout();
    },
  });
}
