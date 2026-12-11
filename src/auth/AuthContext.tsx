import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getToken, onUnauthorized, setToken } from '../api/client';
import { authApi } from '../api/endpoints';
import { AuthContext, WORKER_ROLES } from './auth';
import type { AuthValue, CurrentUser } from './auth';
import type { UserRole } from '../api/types';
import { useAutoShift } from './useAutoShift';

const USER_KEY = 'fcat.user';

function loadUser(): CurrentUser | null {
  if (!getToken()) return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as CurrentUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(loadUser);

  const clear = useCallback(() => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => onUnauthorized(clear), [clear]);

  const login = useCallback(async (username: string, password: string) => {
    const response = await authApi.login(username.trim(), password);
    const roles = (response.roles?.length ? response.roles : [response.role]).filter(
      Boolean,
    ) as UserRole[];
    const next: CurrentUser = {
      username: response.username,
      fullName: response.fullName || response.username,
      roles,
    };
    setToken(response.token);
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    queryClient.clear();
    setUser(next);
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* the token is dropped locally either way */
    }
    clear();
  }, [clear]);

  const value = useMemo<AuthValue>(() => {
    const roles = new Set(user?.roles ?? []);
    // SUPER_ADMIN includes every ADMIN right (the server says so too).
    if (roles.has('SUPER_ADMIN')) roles.add('ADMIN');
    return {
      user,
      login,
      logout,
      hasRole: (...wanted) => wanted.some((role) => roles.has(role)),
      isAdmin: roles.has('ADMIN'),
      isSuperAdmin: roles.has('SUPER_ADMIN'),
      isManager: roles.has('MANAGER') && !roles.has('ADMIN'),
      isWorker: WORKER_ROLES.some((role) => roles.has(role)),
    };
  }, [user, login, logout]);

  // Everyone but a manager alone works shifts (the server refuses start-my to them).
  useAutoShift(user?.username, value.isAdmin || value.isWorker);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
