import { jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getToken, onUnauthorized, setToken } from '../api/client';
import { authApi } from '../api/endpoints';
import { AuthContext, WORKER_ROLES } from './auth';
const USER_KEY = 'fcat.user';
function loadUser() {
    if (!getToken())
        return null;
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    }
    catch {
        return null;
    }
}
export function AuthProvider({ children }) {
    const queryClient = useQueryClient();
    const [user, setUser] = useState(loadUser);
    const clear = useCallback(() => {
        setToken(null);
        localStorage.removeItem(USER_KEY);
        setUser(null);
        queryClient.clear();
    }, [queryClient]);
    useEffect(() => onUnauthorized(clear), [clear]);
    const login = useCallback(async (username, password) => {
        const response = await authApi.login(username.trim(), password);
        const roles = (response.roles?.length ? response.roles : [response.role]).filter(Boolean);
        const next = {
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
        }
        catch {
            /* the token is dropped locally either way */
        }
        clear();
    }, [clear]);
    const value = useMemo(() => {
        const roles = new Set(user?.roles ?? []);
        // SUPER_ADMIN includes every ADMIN right (the server says so too).
        if (roles.has('SUPER_ADMIN'))
            roles.add('ADMIN');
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
    return _jsx(AuthContext.Provider, { value: value, children: children });
}
