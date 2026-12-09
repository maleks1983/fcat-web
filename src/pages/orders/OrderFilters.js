import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ActionIcon, Button, CloseButton, Group, Paper, Popover, SegmentedControl, SimpleGrid, Stack, Text, UnstyledButton, } from '@mantine/core';
import { DatePicker } from '@mantine/dates';
import { IconCalendar, IconExternalLink } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { inGroup } from './orderGroups';
import { novaPoshtaUrl } from '../../lib/novaPoshta';
const TILES = [
    { key: 'working', label: 'В роботі зараз', color: 'slate' },
    { key: 'queue', label: 'Очікують кастомізації', color: 'orange' },
    { key: 'toShip', label: 'До відправки', color: 'pink' },
    { key: 'month', label: 'Виконано цього місяця', color: 'teal' },
];
export function OrderTiles({ orders, value, onChange, }) {
    return (_jsx(SimpleGrid, { cols: { base: 2, md: 4 }, spacing: "sm", mb: "md", children: TILES.map((tile) => {
            const list = orders.filter(inGroup[tile.key]);
            const quantity = list.reduce((sum, o) => sum + (o.quantity ?? 0), 0);
            const active = value === tile.key;
            return (_jsx(UnstyledButton, { onClick: () => onChange(active ? null : tile.key), children: _jsxs(Paper, { withBorder: true, radius: "md", p: "sm", style: {
                        borderColor: active ? `var(--mantine-color-${tile.color}-5)` : undefined,
                        background: active ? `var(--mantine-color-${tile.color}-light)` : undefined,
                        borderLeft: `3px solid var(--mantine-color-${tile.color}-5)`,
                    }, children: [_jsx(Text, { size: "xs", c: "dimmed", children: tile.label }), _jsxs(Group, { gap: 6, align: "baseline", children: [_jsx(Text, { size: "xl", fw: 700, children: quantity }), _jsxs(Text, { size: "sm", c: "dimmed", children: ["\u0448\u0442 \u00B7 ", list.length, " \u043F\u043E\u0441\u0438\u043B."] })] })] }) }, tile.key));
        }) }));
}
const FIELDS = [
    { value: 'shipmentDate', label: 'Відправлено нам' },
    { value: 'receivedDate', label: 'Отримано' },
    { value: 'startWorkDate', label: 'В роботі' },
    { value: 'returnShipmentDate', label: 'Відправлено клієнту' },
];
/** "Dates" button: which date of the order, and a range of days. */
export function PeriodFilter({ value, onChange }) {
    const [opened, setOpened] = useState(false);
    const [field, setField] = useState(value?.field ?? 'shipmentDate');
    const [range, setRange] = useState([value?.from ?? null, value?.to ?? null]);
    const label = value
        ? `${FIELDS.find((f) => f.value === value.field).label}: ${dayjs(value.from).format('DD.MM')}${value.from === value.to ? '' : `–${dayjs(value.to).format('DD.MM')}`}`
        : 'Дати';
    const apply = (next, nextField = field) => {
        setRange(next);
        if (next[0] && next[1]) {
            onChange({ field: nextField, from: next[0], to: next[1] });
            setOpened(false);
        }
    };
    return (_jsxs(Popover, { opened: opened, onChange: setOpened, position: "bottom-end", shadow: "md", withinPortal: true, children: [_jsx(Popover.Target, { children: _jsx(Button, { variant: value ? 'light' : 'default', leftSection: _jsx(IconCalendar, { size: 16 }), rightSection: value ? (_jsx(CloseButton, { size: "xs", component: "span", "aria-label": "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 \u0434\u0430\u0442\u0438", onClick: (event) => {
                            event.stopPropagation();
                            setRange([null, null]);
                            onChange(null);
                        } })) : undefined, onClick: () => setOpened((current) => !current), children: label }) }), _jsx(Popover.Dropdown, { children: _jsxs(Stack, { gap: "sm", children: [_jsx(SegmentedControl, { size: "xs", value: field, onChange: (next) => {
                                setField(next);
                                if (value)
                                    onChange({ ...value, field: next });
                            }, data: FIELDS }), _jsx(DatePicker, { type: "range", allowSingleDateInRange: true, value: range, onChange: (next) => apply(next) }), _jsxs(Group, { justify: "space-between", children: [_jsx(Button, { variant: "subtle", size: "xs", onClick: () => apply([dayjs().startOf('month').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')]), children: "\u0426\u0435\u0439 \u043C\u0456\u0441\u044F\u0446\u044C" }), _jsx(Button, { variant: "subtle", size: "xs", onClick: () => apply([dayjs().subtract(6, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')]), children: "7 \u0434\u043D\u0456\u0432" })] })] }) })] }));
}
/** Small link to the Nova Poshta tracking page, next to a waybill. */
export function TrackLink({ ttn }) {
    const url = novaPoshtaUrl(ttn);
    if (!url)
        return null;
    return (_jsx(ActionIcon, { component: "a", href: url, target: "_blank", rel: "noreferrer", variant: "subtle", color: "gray", size: "sm", title: "\u0412\u0456\u0434\u0441\u0442\u0435\u0436\u0438\u0442\u0438 \u043D\u0430 \u041D\u043E\u0432\u0456\u0439 \u043F\u043E\u0448\u0442\u0456", onClick: (event) => event.stopPropagation(), children: _jsx(IconExternalLink, { size: 14 }) }));
}
