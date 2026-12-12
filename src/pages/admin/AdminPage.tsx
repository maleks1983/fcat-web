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
import { TablesSection } from './TablesSection';
import {
  BoxReportsSection,
  RegistrationsSection,
  ReplacementsSection,
  ReworksSection,
} from './records/FlashingSections';
import { ADMIN_AREA, sectionsOf } from './adminNav';
import { DefectReasonsSection } from './DefectReasonsSection';
import { AuditSection } from './AuditSection';
import type { SectionArea } from './adminNav';

const ELEMENTS: Record<string, ReactNode> = {
  tables: <TablesSection />,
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
  'defect-reasons': <DefectReasonsSection />,
  users: <UsersSection />,
  reports: <ReportsSection />,
  audit: <AuditSection />,
};

/** The sections of one area; the left panel of the app is their menu (on phones, a list here). */
export function SectionsPage({ area }: { area: SectionArea }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const phone = useMediaQuery('(max-width: 48em)');
  const sections = sectionsOf(area);
  const current = sections.find((section) => section.path === pathname.split('/')[2]) ?? sections[0];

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
            onChange={(value) => value && navigate(`${area.base}/${value}`)}
            data={area.groups.map((group) => ({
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
        {sections.map((section) => (
          <Route key={section.path} path={section.path} element={ELEMENTS[section.path]} />
        ))}
        <Route path="*" element={<Navigate to={sections[0].path} replace />} />
      </Routes>
    </>
  );
}

/** Direct edits of the tables: super admin only. */
export default function AdminPage() {
  return <SectionsPage area={ADMIN_AREA} />;
}
