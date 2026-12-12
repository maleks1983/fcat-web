import type { ReactNode } from 'react';
import type { UserRole } from '../../api/types';
import {
  IconAddressBook,
  IconAlertTriangle,
  IconBox,
  IconCalendarEvent,
  IconChartBar,
  IconClockHour4,
  IconCpu,
  IconCircuitBattery,
  IconCpu2,
  IconHistory,
  IconDatabase,
  IconListCheck,
  IconNotebook,
  IconPackages,
  IconRecycle,
  IconReplace,
  IconUsers,
} from '@tabler/icons-react';

export interface AdminNavItem {
  path: string;
  label: string;
  icon: ReactNode;
  /** One line under the title: what the section is for. */
  hint: string;
}

/** Sections of the admin panel (super admin only): direct edits of the tables. */
export const ADMIN_GROUPS: { label: string; sections: AdminNavItem[] }[] = [
  {
    label: 'База даних',
    sections: [
      {
        path: 'tables',
        label: 'Усі таблиці',
        icon: <IconDatabase size={20} />,
        hint: 'Будь-яка таблиця бази як є: користувачі, клієнти, продукти, прошивки, плати… Правка напряму, без перевірок робочих розділів.',
      },
    ],
  },
  {
    label: 'Виробництво',
    sections: [
      {
        path: 'plans',
        label: 'Завдання',
        icon: <IconCalendarEvent size={20} />,
        hint: 'Стан, виконавець і час кожного завдання як є. Тут можна виправити будь-яке поле або видалити завдання; створюють завдання на сторінках «Завдання».',
      },
      {
        path: 'shifts',
        label: 'Робочі зміни',
        icon: <IconClockHour4 size={20} />,
        hint: 'Початок, кінець і виконані операції кожної зміни',
      },
      {
        path: 'work-journal',
        label: 'Журнал роботи',
        icon: <IconNotebook size={20} />,
        hint: 'Скільки якої операції зробив працівник за день. Виправлений тут запис позначається «вручну» і не перезаписується із завдань.',
      },
    ],
  },
  {
    label: 'Прошивка',
    sections: [
      {
        path: 'registrations',
        label: 'Прошиті плати',
        icon: <IconCpu2 size={20} />,
        hint: 'Кожна плата, яку записали станції: номер, прошивка, результат, хто й коли',
      },
      {
        path: 'box-reports',
        label: 'Коробки',
        icon: <IconBox size={20} />,
        hint: 'Звіти коробок: номер, діапазон плат, кількість, прошивка, завдання',
      },
      { path: 'replacements', label: 'Заміни плат', icon: <IconReplace size={20} />, hint: 'Яку плату на яку замінили' },
      {
        path: 'reworks',
        label: 'Переробки',
        icon: <IconRecycle size={20} />,
        hint: 'Плати клієнтів, перепрошиті під час переробки',
      },
    ],
  },
];

/** Everything an admin needs for daily work: reference data (who works, for whom, on what) and reports. */
export const REFERENCE_GROUPS: { label: string; sections: AdminNavItem[] }[] = [
  {
    label: 'Довідники',
    sections: [
      {
        path: 'users',
        label: 'Користувачі',
        icon: <IconUsers size={20} />,
        hint: 'Облікові записи, ролі, номери прошивальників',
      },
      {
        path: 'clients',
        label: 'Клієнти',
        icon: <IconAddressBook size={20} />,
        hint: 'Фізичні та юридичні особи: додавання, картка клієнта, видалення без замовлень',
      },
      {
        path: 'products',
        label: 'Продукти',
        icon: <IconPackages size={20} />,
        hint: 'Продукти, їхні прошивки, файли комплекту й операції',
      },
      { path: 'operations', label: 'Операції', icon: <IconListCheck size={20} />, hint: 'Операції та нормативи часу' },
      { path: 'firmware', label: 'Прошивки', icon: <IconCpu size={20} />, hint: 'Файли прошивок і їхні налаштування' },
      { path: 'board-types', label: 'Типи плат', icon: <IconCircuitBattery size={20} />, hint: 'Типи плат і поля для парсингу тестових даних' },
      {
        path: 'defect-reasons',
        label: 'Причини браку',
        icon: <IconAlertTriangle size={20} />,
        hint: 'Що обирає працівник, коли позначає брак, і що вказують для заміни плати',
      },
    ],
  },
  {
    label: 'Звіти',
    sections: [
      { path: 'reports', label: 'Звіти', icon: <IconChartBar size={20} />, hint: 'Підсумки за місяць і вивантаження' },
      {
        path: 'audit',
        label: 'Журнал змін',
        icon: <IconHistory size={20} />,
        hint: 'Хто, коли й що змінив у застосунку, з даними, які було надіслано',
      },
    ],
  },
];

export interface SectionArea {
  /** Route prefix, e.g. /admin. */
  base: string;
  groups: { label: string; sections: AdminNavItem[] }[];
  /** Who may open it. */
  roles: UserRole[];
}

export const ADMIN_AREA: SectionArea = { base: '/admin', groups: ADMIN_GROUPS, roles: ['SUPER_ADMIN'] };
export const REFERENCE_AREA: SectionArea = { base: '/references', groups: REFERENCE_GROUPS, roles: ['ADMIN'] };

/** The area whose own left-panel menu replaces the main one at this path, if any. */
export function areaOf(pathname: string): SectionArea | null {
  return [ADMIN_AREA, REFERENCE_AREA].find((area) => pathname.startsWith(area.base)) ?? null;
}

export const sectionsOf = (area: SectionArea) => area.groups.flatMap((group) => group.sections);
