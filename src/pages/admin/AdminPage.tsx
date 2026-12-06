import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { ScrollArea, Tabs } from '@mantine/core';
import {
  IconCalendarEvent,
  IconChartBar,
  IconClockHour4,
  IconCpu,
  IconListCheck,
  IconPackages,
  IconUsers,
} from '@tabler/icons-react';
import { PageHeader } from '../../components/common';
import { UsersSection } from './UsersSection';
import { OperationsSection } from './OperationsSection';
import { ProductsSection } from './ProductsSection';
import { FirmwareSection } from './FirmwareSection';
import { PlansSection } from './PlansSection';
import { ShiftsSection } from './ShiftsSection';
import { ReportsSection } from './ReportsSection';

const SECTIONS = [
  { path: 'plans', label: 'Завдання', icon: <IconCalendarEvent size={16} />, element: <PlansSection /> },
  { path: 'users', label: 'Користувачі', icon: <IconUsers size={16} />, element: <UsersSection /> },
  { path: 'products', label: 'Продукти', icon: <IconPackages size={16} />, element: <ProductsSection /> },
  { path: 'operations', label: 'Операції', icon: <IconListCheck size={16} />, element: <OperationsSection /> },
  { path: 'firmware', label: 'Прошивки', icon: <IconCpu size={16} />, element: <FirmwareSection /> },
  { path: 'shifts', label: 'Робочі зміни', icon: <IconClockHour4 size={16} />, element: <ShiftsSection /> },
  { path: 'reports', label: 'Звіти', icon: <IconChartBar size={16} />, element: <ReportsSection /> },
];

export default function AdminPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = pathname.split('/')[2] || SECTIONS[0].path;

  return (
    <>
      <PageHeader
        title="Адміністрування"
        description="Натисніть на значення в таблиці, щоб змінити його на місці"
      />
      <ScrollArea type="never" mb="md">
        <Tabs
          value={current}
          onChange={(value) => value && navigate(`/admin/${value}`)}
          variant="pills"
          radius="xl"
        >
          <Tabs.List style={{ flexWrap: 'nowrap' }}>
            {SECTIONS.map((section) => (
              <Tabs.Tab key={section.path} value={section.path} leftSection={section.icon}>
                {section.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
      </ScrollArea>
      <Routes>
        {SECTIONS.map((section) => (
          <Route key={section.path} path={section.path} element={section.element} />
        ))}
        <Route path="*" element={<Navigate to={SECTIONS[0].path} replace />} />
      </Routes>
    </>
  );
}
