import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Group, Select, Stack, Text, Title } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { UsersSection } from './UsersSection';
import { OperationsSection } from './OperationsSection';
import { ProductsSection } from './ProductsSection';
import { FirmwareSection } from './FirmwareSection';
import { BoardTypesSection } from './BoardTypesSection';
import { PlansSection } from './PlansSection';
import { ShiftsSection } from './ShiftsSection';
import { ReportsSection } from './ReportsSection';
import { ClientsSection } from './ClientsSection';
import { WorkJournalSection } from './WorkJournalSection';
import {
  BoxReportsSection,
  RegistrationsSection,
  ReplacementsSection,
  ReworksSection,
} from './records/FlashingSections';
import { ADMIN_GROUPS, ADMIN_SECTIONS } from './adminNav';

const ELEMENTS: Record<string, ReactNode> = {
  plans: <PlansSection />,
  shifts: <ShiftsSection />,
  'work-journal': <WorkJournalSection />,
  registrations: <RegistrationsSection />,
  'box-reports': <BoxReportsSection />,
  replacements: <ReplacementsSection />,
  reworks: <ReworksSection />,
  clients: <ClientsSection />,
  products: <ProductsSection />,
  operations: <OperationsSection />,
  firmware: <FirmwareSection />,
  'board-types': <BoardTypesSection />,
  users: <UsersSection />,
  reports: <ReportsSection />,
};

/** The sections themselves; the left panel of the app is their menu (on phones, a list here). */
export default function AdminPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const phone = useMediaQuery('(max-width: 48em)');
  const current = ADMIN_SECTIONS.find((section) => section.path === pathname.split('/')[2]) ?? ADMIN_SECTIONS[0];

  return (
    <>
      <Group justify="space-between" align="flex-end" mb="md" gap="sm">
        <Stack gap={0}>
          <Title order={3}>{current.label}</Title>
          <Text size="sm" c="dimmed">
            {current.hint}
          </Text>
        </Stack>
        {phone && (
          <Select
            value={current.path}
            onChange={(value) => value && navigate(`/admin/${value}`)}
            data={ADMIN_GROUPS.map((group) => ({
              group: group.label,
              items: group.sections.map((section) => ({ value: section.path, label: section.label })),
            }))}
            allowDeselect={false}
            w="100%"
            aria-label="Розділ"
          />
        )}
      </Group>
      <Routes>
        {ADMIN_SECTIONS.map((section) => (
          <Route key={section.path} path={section.path} element={ELEMENTS[section.path]} />
        ))}
        <Route path="*" element={<Navigate to={ADMIN_SECTIONS[0].path} replace />} />
      </Routes>
    </>
  );
}
