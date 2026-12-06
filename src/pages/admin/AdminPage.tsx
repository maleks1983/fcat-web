import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Box, Card, Group, NavLink, Select, Stack, Text, Title } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconAddressBook,
  IconBox,
  IconCalendarEvent,
  IconChartBar,
  IconClockHour4,
  IconCpu,
  IconCpu2,
  IconListCheck,
  IconPackages,
  IconRecycle,
  IconReplace,
  IconUsers,
} from '@tabler/icons-react';
import { UsersSection } from './UsersSection';
import { OperationsSection } from './OperationsSection';
import { ProductsSection } from './ProductsSection';
import { FirmwareSection } from './FirmwareSection';
import { PlansSection } from './PlansSection';
import { ShiftsSection } from './ShiftsSection';
import { ReportsSection } from './ReportsSection';
import { ClientsSection } from './ClientsSection';
import {
  BoxReportsSection,
  RegistrationsSection,
  ReplacementsSection,
  ReworksSection,
} from './records/FlashingSections';

interface Section {
  path: string;
  label: string;
  icon: ReactNode;
  /** One line under the title: what the section is for. */
  hint: string;
  element: ReactNode;
}

const GROUPS: { label: string; sections: Section[] }[] = [
  {
    label: 'Виробництво',
    sections: [
      {
        path: 'plans',
        label: 'Завдання',
        icon: <IconCalendarEvent size={18} />,
        hint: 'План, стан, виконавець і час кожного завдання. Зміна тут лише виправляє запис.',
        element: <PlansSection />,
      },
      {
        path: 'shifts',
        label: 'Робочі зміни',
        icon: <IconClockHour4 size={18} />,
        hint: 'Початок, кінець і виконані операції кожної зміни',
        element: <ShiftsSection />,
      },
    ],
  },
  {
    label: 'Прошивка',
    sections: [
      {
        path: 'registrations',
        label: 'Прошиті плати',
        icon: <IconCpu2 size={18} />,
        hint: 'Кожна плата, яку записали станції: номер, прошивка, результат, хто й коли',
        element: <RegistrationsSection />,
      },
      {
        path: 'box-reports',
        label: 'Коробки',
        icon: <IconBox size={18} />,
        hint: 'Звіти коробок: номер, діапазон плат, кількість, прошивка',
        element: <BoxReportsSection />,
      },
      {
        path: 'replacements',
        label: 'Заміни плат',
        icon: <IconReplace size={18} />,
        hint: 'Яку плату на яку замінили',
        element: <ReplacementsSection />,
      },
      {
        path: 'reworks',
        label: 'Переробки',
        icon: <IconRecycle size={18} />,
        hint: 'Плати клієнтів, перепрошиті під час переробки',
        element: <ReworksSection />,
      },
    ],
  },
  {
    label: 'Довідники',
    sections: [
      {
        path: 'clients',
        label: 'Клієнти',
        icon: <IconAddressBook size={18} />,
        hint: 'Імена й телефони клієнтів; клієнта без замовлень можна видалити',
        element: <ClientsSection />,
      },
      {
        path: 'products',
        label: 'Продукти',
        icon: <IconPackages size={18} />,
        hint: 'Продукти, їхні прошивки, файли комплекту й операції',
        element: <ProductsSection />,
      },
      {
        path: 'operations',
        label: 'Операції',
        icon: <IconListCheck size={18} />,
        hint: 'Операції та нормативи часу',
        element: <OperationsSection />,
      },
      {
        path: 'firmware',
        label: 'Прошивки',
        icon: <IconCpu size={18} />,
        hint: 'Файли прошивок і їхні налаштування',
        element: <FirmwareSection />,
      },
    ],
  },
  {
    label: 'Люди й звіти',
    sections: [
      {
        path: 'users',
        label: 'Користувачі',
        icon: <IconUsers size={18} />,
        hint: 'Облікові записи, ролі, номери прошивальників',
        element: <UsersSection />,
      },
      {
        path: 'reports',
        label: 'Звіти',
        icon: <IconChartBar size={18} />,
        hint: 'Підсумки за місяць і вивантаження',
        element: <ReportsSection />,
      },
    ],
  },
];

const SECTIONS = GROUPS.flatMap((group) => group.sections);

export default function AdminPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const wide = useMediaQuery('(min-width: 62em)');
  const current = SECTIONS.find((section) => section.path === pathname.split('/')[2]) ?? SECTIONS[0];
  const go = (path: string) => navigate(`/admin/${path}`);

  return (
    <Group align="flex-start" gap="lg" wrap="nowrap">
      {wide && (
        <Card withBorder radius="lg" padding="xs" w={230} style={{ flex: 'none', position: 'sticky', top: 76 }}>
          <Stack gap="sm">
            {GROUPS.map((group) => (
              <Box key={group.label}>
                <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="sm" pt={4} pb={2}>
                  {group.label}
                </Text>
                {group.sections.map((section) => (
                  <NavLink
                    key={section.path}
                    label={section.label}
                    leftSection={section.icon}
                    active={section.path === current.path}
                    onClick={() => go(section.path)}
                    variant="light"
                    style={{ borderRadius: 'var(--mantine-radius-md)' }}
                  />
                ))}
              </Box>
            ))}
          </Stack>
        </Card>
      )}

      <Box style={{ flex: 1, minWidth: 0 }}>
        <Group justify="space-between" align="flex-end" mb="md" gap="sm">
          <Stack gap={2}>
            <Text size="xs" c="dimmed" fw={600} tt="uppercase">
              Адміністрування
            </Text>
            <Title order={2}>{current.label}</Title>
            <Text size="sm" c="dimmed">
              {current.hint}
            </Text>
          </Stack>
          {!wide && (
            <Select
              value={current.path}
              onChange={(value) => value && go(value)}
              data={GROUPS.map((group) => ({
                group: group.label,
                items: group.sections.map((section) => ({ value: section.path, label: section.label })),
              }))}
              allowDeselect={false}
              w={220}
              aria-label="Розділ"
            />
          )}
        </Group>
        <Routes>
          {SECTIONS.map((section) => (
            <Route key={section.path} path={section.path} element={section.element} />
          ))}
          <Route path="*" element={<Navigate to={SECTIONS[0].path} replace />} />
        </Routes>
      </Box>
    </Group>
  );
}
