import type { ReactNode } from 'react';
import {
  IconAlertTriangle,
  IconChartBar,
  IconBooks,
  IconBriefcase,
  IconBuildingFactory2,
  IconBuildingWarehouse,
  IconCalendarEvent,
  IconCpu,
  IconGridDots,
  IconHome,
  IconNotebook,
  IconPackage,
  IconRecycle,
  IconSettings,
  IconTools,
} from '@tabler/icons-react';
import type { UserRole } from './api/types';
import { WORKER_ROLES } from './auth/auth';

export interface NavItem {
  path: string;
  label: string;
  short: string;
  icon: ReactNode;
  /** Who sees it; absent → everyone who is logged in. */
  roles?: UserRole[];
  /** Shown in the phone's bottom bar (the first four that the user may see). */
  mobile?: boolean;
  /** Other pages that belong to this section: the item stays highlighted on them. */
  also?: string[];
}

/** A top-level entry of the main menu: one page, or a section with its own pages. */
export interface NavGroup {
  label: string;
  icon: ReactNode;
  /** The section's accent (main production, rework), so the two read apart in the menu. */
  color?: string;
  items: NavItem[];
}

export type NavEntry = NavItem | NavGroup;

export const isGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;

export const NAV: NavEntry[] = [
  { path: '/', label: 'Головна', short: 'Головна', icon: <IconHome size={20} />, mobile: true },
  {
    path: '/my-work',
    label: 'Моя робота',
    short: 'Робота',
    icon: <IconBriefcase size={20} />,
    roles: WORKER_ROLES,
    mobile: true,
  },
  {
    // New boards: the production plan, flashing them and what we make.
    label: 'Основне виробництво',
    icon: <IconBuildingFactory2 size={20} />,
    color: 'indigo',
    items: [
      {
        path: '/production/plans',
        label: 'Завдання',
        short: 'Виробництво',
        icon: <IconCalendarEvent size={20} />,
        roles: ['ADMIN'],
      },
      {
        path: '/production/work',
        label: 'Прошиті плати',
        short: 'Прошито',
        icon: <IconChartBar size={20} />,
        roles: ['ADMIN'],
      },
      {
        path: '/firmware',
        label: 'Прошивки',
        short: 'Прошивки',
        icon: <IconCpu size={20} />,
        roles: ['ADMIN', 'FLASHER'],
      },
      {
        path: '/products',
        label: 'Каталог продуктів',
        short: 'Продукти',
        icon: <IconGridDots size={20} />,
        roles: ['ADMIN'],
      },
    ],
  },
  {
    // Clients' boards: their orders and the rework of what they sent.
    label: 'Кастомізація',
    icon: <IconTools size={20} />,
    color: 'orange',
    items: [
      {
        path: '/orders',
        label: 'Замовлення',
        short: 'Замовлення',
        icon: <IconPackage size={20} />,
        roles: ['ADMIN'],
        mobile: true,
      },
      {
        path: '/customization/plans',
        label: 'Завдання',
        short: 'Переробка',
        icon: <IconRecycle size={20} />,
        roles: ['ADMIN'],
      },
    ],
  },
  {
    path: '/warehouse',
    label: 'Склад',
    short: 'Склад',
    icon: <IconBuildingWarehouse size={20} />,
    roles: ['ADMIN', 'WAREHOUSE_KEEPER'],
    mobile: true,
    /** Pages opened from the warehouse: board history, a box. */
    also: ['/board-history', '/box'],
  },
  {
    path: '/quality',
    label: 'Якість',
    short: 'Якість',
    icon: <IconAlertTriangle size={20} />,
    roles: ['ADMIN'],
  },
  {
    path: '/work-log',
    label: 'Журнал роботи',
    short: 'Журнал',
    icon: <IconNotebook size={20} />,
    roles: ['ADMIN'],
  },
  {
    path: '/references',
    label: 'Довідники',
    short: 'Довідники',
    icon: <IconBooks size={20} />,
    roles: ['ADMIN'],
  },
  {
    path: '/admin',
    label: 'Адміністрування',
    short: 'Адмін',
    icon: <IconSettings size={20} />,
    roles: ['SUPER_ADMIN'],
    mobile: true,
  },
];

/** The main menu as this user sees it: pages they may open, sections with at least one such page. */
export function visibleEntries(hasRole: (...roles: UserRole[]) => boolean): NavEntry[] {
  const allowed = (item: NavItem) => !item.roles || hasRole(...item.roles);
  return NAV.flatMap((entry): NavEntry[] => {
    if (!isGroup(entry)) return allowed(entry) ? [entry] : [];
    const items = entry.items.filter(allowed);
    return items.length ? [{ ...entry, items }] : [];
  });
}

/** Every page of the menu this user may open, sections unfolded, in menu order. */
export function visibleItems(hasRole: (...roles: UserRole[]) => boolean): NavItem[] {
  return visibleEntries(hasRole).flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}
