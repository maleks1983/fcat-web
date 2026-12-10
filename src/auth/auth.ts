// The signed-in user: shared types, the context and the useAuth hook. The provider that fills the
// context is in AuthContext.tsx (kept apart so that file exports only a component).
import { createContext, useContext } from 'react';
import type { UserRole } from '../api/types';

export interface CurrentUser {
  username: string;
  fullName: string;
  roles: UserRole[];
}

export interface AuthValue {
  user: CurrentUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  isAdmin: boolean;
  /** Opens the administration section; a super admin is also an admin. */
  isSuperAdmin: boolean;
  /** Watches the production overview on the home page, read-only (an admin already sees it). */
  isManager: boolean;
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

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth outside AuthProvider');
  return value;
}
