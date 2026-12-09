import { jsx as _jsx } from "react/jsx-runtime";
import { IconAddressBook, IconBox, IconCalendarEvent, IconChartBar, IconClockHour4, IconCpu, IconCircuitBattery, IconCpu2, IconDatabase, IconListCheck, IconNotebook, IconPackages, IconRecycle, IconReplace, IconUsers, } from '@tabler/icons-react';
/** Sections of the admin panel (super admin only): direct edits of the tables. */
export const ADMIN_GROUPS = [
    {
        label: 'База даних',
        sections: [
            {
                path: 'tables',
                label: 'Усі таблиці',
                icon: _jsx(IconDatabase, { size: 20 }),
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
                icon: _jsx(IconCalendarEvent, { size: 20 }),
                hint: 'План, стан, виконавець і час кожного завдання. Зміна тут лише виправляє запис.',
            },
            {
                path: 'shifts',
                label: 'Робочі зміни',
                icon: _jsx(IconClockHour4, { size: 20 }),
                hint: 'Початок, кінець і виконані операції кожної зміни',
            },
            {
                path: 'work-journal',
                label: 'Журнал роботи',
                icon: _jsx(IconNotebook, { size: 20 }),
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
                icon: _jsx(IconCpu2, { size: 20 }),
                hint: 'Кожна плата, яку записали станції: номер, прошивка, результат, хто й коли',
            },
            {
                path: 'box-reports',
                label: 'Коробки',
                icon: _jsx(IconBox, { size: 20 }),
                hint: 'Звіти коробок: номер, діапазон плат, кількість, прошивка, завдання',
            },
            { path: 'replacements', label: 'Заміни плат', icon: _jsx(IconReplace, { size: 20 }), hint: 'Яку плату на яку замінили' },
            {
                path: 'reworks',
                label: 'Переробки',
                icon: _jsx(IconRecycle, { size: 20 }),
                hint: 'Плати клієнтів, перепрошиті під час переробки',
            },
        ],
    },
];
/** Everything an admin needs for daily work: reference data (who works, for whom, on what) and reports. */
export const REFERENCE_GROUPS = [
    {
        label: 'Довідники',
        sections: [
            {
                path: 'users',
                label: 'Користувачі',
                icon: _jsx(IconUsers, { size: 20 }),
                hint: 'Облікові записи, ролі, номери прошивальників',
            },
            {
                path: 'clients',
                label: 'Клієнти',
                icon: _jsx(IconAddressBook, { size: 20 }),
                hint: 'Імена й телефони клієнтів; клієнта без замовлень можна видалити',
            },
            {
                path: 'products',
                label: 'Продукти',
                icon: _jsx(IconPackages, { size: 20 }),
                hint: 'Продукти, їхні прошивки, файли комплекту й операції',
            },
            { path: 'operations', label: 'Операції', icon: _jsx(IconListCheck, { size: 20 }), hint: 'Операції та нормативи часу' },
            { path: 'firmware', label: 'Прошивки', icon: _jsx(IconCpu, { size: 20 }), hint: 'Файли прошивок і їхні налаштування' },
            { path: 'board-types', label: 'Типи плат', icon: _jsx(IconCircuitBattery, { size: 20 }), hint: 'Типи плат і поля для парсингу тестових даних' },
        ],
    },
    {
        label: 'Звіти',
        sections: [
            { path: 'reports', label: 'Звіти', icon: _jsx(IconChartBar, { size: 20 }), hint: 'Підсумки за місяць і вивантаження' },
        ],
    },
];
export const ADMIN_AREA = { base: '/admin', groups: ADMIN_GROUPS, roles: ['SUPER_ADMIN'] };
export const REFERENCE_AREA = { base: '/references', groups: REFERENCE_GROUPS, roles: ['ADMIN'] };
/** The area whose own left-panel menu replaces the main one at this path, if any. */
export function areaOf(pathname) {
    return [ADMIN_AREA, REFERENCE_AREA].find((area) => pathname.startsWith(area.base)) ?? null;
}
export const sectionsOf = (area) => area.groups.flatMap((group) => group.sections);
