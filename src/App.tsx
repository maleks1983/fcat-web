import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Center, Loader, Stack, Text, Title } from '@mantine/core';
import { useAuth, WORKER_ROLES } from './auth/auth';
import { AppLayout } from './layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import type { UserRole } from './api/types';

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
const ProductionWorkPage = lazy(() => import('./pages/ProductionWorkPage'));
const QualityPage = lazy(() => import('./pages/QualityPage'));

function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const { hasRole } = useAuth();
  if (!hasRole(...roles)) {
    return (
      <Center py={80}>
        <Stack align="center" gap="xs">
          <Title order={3}>Немає доступу</Title>
          <Text c="dimmed">Ця сторінка доступна іншим ролям.</Text>
        </Stack>
      </Center>
    );
  }
  return children;
}

const pageLoader = (
  <Center py={80}>
    <Loader />
  </Center>
);

export function App() {
  const { user } = useAuth();

  if (!user) return <LoginPage />;

  return (
    <AppLayout>
      <Suspense fallback={pageLoader}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/my-work"
            element={
              <RequireRole roles={WORKER_ROLES}>
                <MyWorkPage />
              </RequireRole>
            }
          />
          <Route
            path="/warehouse"
            element={
              <RequireRole roles={['ADMIN', 'WAREHOUSE_KEEPER']}>
                <WarehousePage />
              </RequireRole>
            }
          />
          <Route path="/box/:boxId" element={<BoxPage />} />
          <Route
            path="/products"
            element={
              <RequireRole roles={['ADMIN']}>
                <ProductCatalogPage />
              </RequireRole>
            }
          />
          <Route
            path="/production/plans"
            element={
              <RequireRole roles={['ADMIN']}>
                <PlansByKindPage kind="production" />
              </RequireRole>
            }
          />
          <Route
            path="/quality"
            element={
              <RequireRole roles={['ADMIN']}>
                <QualityPage />
              </RequireRole>
            }
          />
          <Route
            path="/production/work"
            element={
              <RequireRole roles={['ADMIN']}>
                <ProductionWorkPage />
              </RequireRole>
            }
          />
          <Route
            path="/customization/plans"
            element={
              <RequireRole roles={['ADMIN']}>
                <PlansByKindPage kind="customization" />
              </RequireRole>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireRole roles={['ADMIN']}>
                <OrdersPage />
              </RequireRole>
            }
          />
          <Route
            path="/work-log"
            element={
              <RequireRole roles={['ADMIN']}>
                <WorkLogPage />
              </RequireRole>
            }
          />
          <Route
            path="/firmware"
            element={
              <RequireRole roles={['ADMIN', 'FLASHER']}>
                <FirmwareLibraryPage />
              </RequireRole>
            }
          />
          <Route
            path="/board-history"
            element={
              <RequireRole roles={['ADMIN', 'WAREHOUSE_KEEPER']}>
                <BoardHistoryPage />
              </RequireRole>
            }
          />
          <Route
            path="/references/*"
            element={
              <RequireRole roles={['ADMIN']}>
                <ReferencesPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/*"
            element={
              <RequireRole roles={['SUPER_ADMIN']}>
                <AdminPage />
              </RequireRole>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppLayout>
  );
}
