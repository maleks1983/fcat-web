import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ActionIcon, Badge, Group, Stack, Text, Title, Tooltip } from '@mantine/core';
import { IconPencil, IconTrash } from '@tabler/icons-react';
import { ORDER_STATUS_COLORS, WORK_COLORS, orderStatusLabel, workLabel, } from '../lib/labels';
export function PageHeader({ title, description, actions, }) {
    return (_jsxs(Group, { justify: "space-between", align: "flex-end", mb: "lg", gap: "sm", wrap: "wrap", children: [_jsxs(Stack, { gap: 2, children: [_jsx(Title, { order: 2, fz: { base: 22, sm: 26 }, children: title }), description && (_jsx(Text, { c: "dimmed", size: "sm", children: description }))] }), actions && _jsx(Group, { gap: "sm", children: actions })] }));
}
export function OrderStatusBadge({ status, active, }) {
    const color = active ? 'slate' : ORDER_STATUS_COLORS[status] ?? 'gray';
    return (_jsx(Badge, { color: color, variant: active ? 'filled' : 'light', radius: "sm", tt: "none", children: orderStatusLabel(status, active) }));
}
export function WorkBadge({ status }) {
    return (_jsx(Badge, { color: WORK_COLORS[status ?? ''] ?? 'gray', variant: "light", radius: "sm", tt: "none", children: workLabel(status) }));
}
export function RowActions({ onEdit, onDelete, children, }) {
    return (_jsxs(_Fragment, { children: [children, onEdit && (_jsx(Tooltip, { label: "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438", children: _jsx(ActionIcon, { variant: "subtle", onClick: onEdit, "aria-label": "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438", children: _jsx(IconPencil, { size: 18 }) }) })), onDelete && (_jsx(Tooltip, { label: "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438", children: _jsx(ActionIcon, { variant: "subtle", color: "red", onClick: onDelete, "aria-label": "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438", children: _jsx(IconTrash, { size: 18 }) }) }))] }));
}
export function StatCard({ label, value, hint, icon, color = 'slate', }) {
    return (_jsxs(Group, { gap: "md", wrap: "nowrap", p: "md", style: {
            border: '1px solid var(--mantine-color-default-border)',
            borderRadius: 'var(--mantine-radius-lg)',
            background: 'var(--mantine-color-body)',
        }, children: [icon && (_jsx(ActionIcon, { size: 44, radius: "md", variant: "light", color: color, component: "div", children: icon })), _jsxs(Stack, { gap: 0, style: { minWidth: 0 }, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, lts: 0.3, children: label }), _jsx(Text, { fz: 24, fw: 700, lh: 1.2, children: value }), hint && (_jsx(Text, { size: "xs", c: "dimmed", children: hint }))] })] }));
}
