import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Center, Loader, Stack, Text, Title } from '@mantine/core';
import { useAuth, WORKER_ROLES } from './auth/auth';
import { AppLayout } from './layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
const HomePage = lazy(() => import('./pages/HomePage'));
const MyWorkPage = lazy(() => import('./pages/MyWorkPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const WorkLogPage = lazy(() => import('./pages/WorkLogPage'));
const FirmwareLibraryPage = lazy(() => import('./pages/FirmwareLibraryPage'));
const BoardHistoryPage = lazy(() => import('./pages/BoardHistoryPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const ReferencesPage = lazy(() => import('./pages/admin/ReferencesPage'));
const WarehousePage = lazy(() => import('./pages/WarehousePage'));
const BoxPage = lazy(() => import('./pages/BoxPage'));
const ProductCatalogPage = lazy(() => import('./pages/ProductCatalogPage'));
const PlansByKindPage = lazy(() => import('./pages/PlansByKindPage'));
function RequireRole({ roles, children }) {
    const { hasRole } = useAuth();
    if (!hasRole(...roles)) {
        return (_jsx(Center, { py: 80, children: _jsxs(Stack, { align: "center", gap: "xs", children: [_jsx(Title, { order: 3, children: "\u041D\u0435\u043C\u0430\u0454 \u0434\u043E\u0441\u0442\u0443\u043F\u0443" }), _jsx(Text, { c: "dimmed", children: "\u0426\u044F \u0441\u0442\u043E\u0440\u0456\u043D\u043A\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0456\u043D\u0448\u0438\u043C \u0440\u043E\u043B\u044F\u043C." })] }) }));
    }
    return children;
}
const pageLoader = (_jsx(Center, { py: 80, children: _jsx(Loader, {}) }));
export function App() {
    const { user } = useAuth();
    if (!user)
        return _jsx(LoginPage, {});
    return (_jsx(AppLayout, { children: _jsx(Suspense, { fallback: pageLoader, children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(HomePage, {}) }), _jsx(Route, { path: "/my-work", element: _jsx(RequireRole, { roles: WORKER_ROLES, children: _jsx(MyWorkPage, {}) }) }), _jsx(Route, { path: "/warehouse", element: _jsx(RequireRole, { roles: ['ADMIN', 'WAREHOUSE_KEEPER'], children: _jsx(WarehousePage, {}) }) }), _jsx(Route, { path: "/box/:boxId", element: _jsx(BoxPage, {}) }), _jsx(Route, { path: "/products", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(ProductCatalogPage, {}) }) }), _jsx(Route, { path: "/production/plans", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(PlansByKindPage, { kind: "production" }) }) }), _jsx(Route, { path: "/customization/plans", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(PlansByKindPage, { kind: "customization" }) }) }), _jsx(Route, { path: "/orders", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(OrdersPage, {}) }) }), _jsx(Route, { path: "/work-log", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(WorkLogPage, {}) }) }), _jsx(Route, { path: "/firmware", element: _jsx(RequireRole, { roles: ['ADMIN', 'FLASHER'], children: _jsx(FirmwareLibraryPage, {}) }) }), _jsx(Route, { path: "/board-history", element: _jsx(RequireRole, { roles: ['ADMIN', 'WAREHOUSE_KEEPER'], children: _jsx(BoardHistoryPage, {}) }) }), _jsx(Route, { path: "/references/*", element: _jsx(RequireRole, { roles: ['ADMIN'], children: _jsx(ReferencesPage, {}) }) }), _jsx(Route, { path: "/admin/*", element: _jsx(RequireRole, { roles: ['SUPER_ADMIN'], children: _jsx(AdminPage, {}) }) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }) }));
}
