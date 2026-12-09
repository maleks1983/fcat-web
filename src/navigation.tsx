import type { ReactNode } from 'react';
import {
  IconBooks,
  IconBriefcase,
  IconBuildingWarehouse,
  IconCpu,
  IconGridDots,
  IconHome,
  IconNotebook,
  IconPackage,
  IconSettings,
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

export const NAV_ITEMS: NavItem[] = [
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
    path: '/orders',
    label: 'Замовлення',
    short: 'Замовлення',
    icon: <IconPackage size={20} />,
    roles: ['ADMIN'],
    mobile: true,
  },
  {
    path: '/work-log',
    label: 'Журнал роботи',
    short: 'Журнал',
    icon: <IconNotebook size={20} />,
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

export function visibleItems(hasRole: (...roles: UserRole[]) => boolean): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || hasRole(...item.roles));
}
