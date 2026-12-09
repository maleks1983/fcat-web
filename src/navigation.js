import { jsx as _jsx } from "react/jsx-runtime";
import { IconBooks, IconBriefcase, IconBuildingFactory2, IconBuildingWarehouse, IconCalendarEvent, IconCpu, IconGridDots, IconHome, IconNotebook, IconPackage, IconRecycle, IconSettings, IconTools, } from '@tabler/icons-react';
import { WORKER_ROLES } from './auth/auth';
export const isGroup = (entry) => 'items' in entry;
export const NAV = [
    { path: '/', label: 'Головна', short: 'Головна', icon: _jsx(IconHome, { size: 20 }), mobile: true },
    {
        path: '/my-work',
        label: 'Моя робота',
        short: 'Робота',
        icon: _jsx(IconBriefcase, { size: 20 }),
        roles: WORKER_ROLES,
        mobile: true,
    },
    {
        // New boards: the production plan, flashing them and what we make.
        label: 'Продакшн',
        icon: _jsx(IconBuildingFactory2, { size: 20 }),
        items: [
            {
                path: '/production/plans',
                label: 'Завдання',
                short: 'Виробництво',
                icon: _jsx(IconCalendarEvent, { size: 20 }),
                roles: ['ADMIN'],
            },
            {
                path: '/firmware',
                label: 'Прошивки',
                short: 'Прошивки',
                icon: _jsx(IconCpu, { size: 20 }),
                roles: ['ADMIN', 'FLASHER'],
            },
            {
                path: '/products',
                label: 'Каталог продуктів',
                short: 'Продукти',
                icon: _jsx(IconGridDots, { size: 20 }),
                roles: ['ADMIN'],
            },
        ],
    },
    {
        // Clients' boards: their orders and the rework of what they sent.
        label: 'Кастомізація',
        icon: _jsx(IconTools, { size: 20 }),
        items: [
            {
                path: '/orders',
                label: 'Замовлення',
                short: 'Замовлення',
                icon: _jsx(IconPackage, { size: 20 }),
                roles: ['ADMIN'],
                mobile: true,
            },
            {
                path: '/customization/plans',
                label: 'Завдання',
                short: 'Переробка',
                icon: _jsx(IconRecycle, { size: 20 }),
                roles: ['ADMIN'],
            },
        ],
    },
    {
        path: '/warehouse',
        label: 'Склад',
        short: 'Склад',
        icon: _jsx(IconBuildingWarehouse, { size: 20 }),
        roles: ['ADMIN', 'WAREHOUSE_KEEPER'],
        mobile: true,
        /** Pages opened from the warehouse: board history, a box. */
        also: ['/board-history', '/box'],
    },
    {
        path: '/work-log',
        label: 'Журнал роботи',
        short: 'Журнал',
        icon: _jsx(IconNotebook, { size: 20 }),
        roles: ['ADMIN'],
    },
    {
        path: '/references',
        label: 'Довідники',
        short: 'Довідники',
        icon: _jsx(IconBooks, { size: 20 }),
        roles: ['ADMIN'],
    },
    {
        path: '/admin',
        label: 'Адміністрування',
        short: 'Адмін',
        icon: _jsx(IconSettings, { size: 20 }),
        roles: ['SUPER_ADMIN'],
        mobile: true,
    },
];
/** The main menu as this user sees it: pages they may open, sections with at least one such page. */
export function visibleEntries(hasRole) {
    const allowed = (item) => !item.roles || hasRole(...item.roles);
    return NAV.flatMap((entry) => {
        if (!isGroup(entry))
            return allowed(entry) ? [entry] : [];
        const items = entry.items.filter(allowed);
        return items.length ? [{ ...entry, items }] : [];
    });
}
/** Every page of the menu this user may open, sections unfolded, in menu order. */
export function visibleItems(hasRole) {
    return visibleEntries(hasRole).flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}
