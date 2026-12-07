import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getToken, onUnauthorized, setToken } from '../api/client';
import { authApi } from '../api/endpoints';
import type { UserRole } from '../api/types';

export interface CurrentUser {
  username: string;
  fullName: string;
  roles: UserRole[];
}

interface AuthValue {
  user: CurrentUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  isAdmin: boolean;
  /** Opens the administration section; a super admin is also an admin. */
  isSuperAdmin: boolean;
  /** Takes tasks and works shifts (any production role; ADMIN alone is not one). */
  isWorker: boolean;
}

export const WORKER_ROLES: UserRole[] = [
  'OPERATOR',
  'FLASHER',
  'TESTER',
  'WAREHOUSE_KEEPER',
  'CASE_PRINTER',
];

const USER_KEY = 'fcat.user';
const AuthContext = createContext<AuthValue | null>(null);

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
      isWorker: WORKER_ROLES.some((role) => roles.has(role)),
    };
  }, [user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth outside AuthProvider');
  return value;
}
