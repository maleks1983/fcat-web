// The signed-in user: shared types, the context and the useAuth hook. The provider that fills the
// context is in AuthContext.tsx (kept apart so that file exports only a component).
import { createContext, useContext } from 'react';
export const WORKER_ROLES = [
    'OPERATOR',
    'FLASHER',
    'TESTER',
    'WAREHOUSE_KEEPER',
    'CASE_PRINTER',
];
export const AuthContext = createContext(null);
export function useAuth() {
    const value = useContext(AuthContext);
    if (!value)
        throw new Error('useAuth outside AuthProvider');
    return value;
}
