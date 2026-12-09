import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Group, Modal, NumberInput, SegmentedControl, Select, SimpleGrid, Stack, Text, Textarea, Tooltip, } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { IconChevronLeft, IconChevronRight, IconPlus } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys, ordersApi, plansApi, productsApi } from '../../api/endpoints';
import { WORK_LABELS } from '../../lib/labels';
import { Comment } from '../../components/Comment';
import { DataTable } from '../../components/DataTable';
import { RowActions, WorkBadge } from '../../components/common';
import { formatDate, formatDateTime, toIsoDate, today } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';
import { DaySummary } from './DaySummary';
const toSave = (plan) => ({
    planDate: plan.planDate,
    productId: plan.productId,
    orderRequestId: plan.orderRequestId,
    quantity: plan.quantity,
    comment: plan.comment,
});
/** Table columns saved through PATCH /api/admin/date-plans/{id}, and the field each one is there. */
const ADMIN_FIELDS = {
    status: 'operationStatus',
    state: 'state',
    assigneeId: 'assigneeId',
    startedAt: 'startedAt',
    completedAt: 'completedAt',
    actualQuantity: 'actualQuantity',
    boxId: 'boxId',
};
const OPERATION_OPTIONS = ['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY'].map((value) => ({ value, label: WORK_LABELS[value] }));
const STATE_OPTIONS = [
    { value: 'WAITING', label: 'Очікує' },
    { value: 'IN_PROGRESS', label: 'В роботі' },
    { value: 'DONE', label: 'Виконано' },
];
const idOrNull = (value) => (value === null || value === undefined || value === '' ? null : Number(value));
function planState(plan) {
    if (plan.completed)
        return _jsx(Badge, { color: "green", variant: "light", tt: "none", children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u043E" });
    if (plan.started)
        return _jsx(Badge, { color: "slate", variant: "filled", tt: "none", children: "\u0412 \u0440\u043E\u0431\u043E\u0442\u0456" });
    return _jsx(Badge, { color: "gray", variant: "light", tt: "none", children: "\u041E\u0447\u0456\u043A\u0443\u0454" });
}
export function PlansSection() {
    const [scope, setScope] = useState('day');
    const [date, setDate] = useState(today());
    const [editing, setEditing] = useState(null);
    const plans = useQuery({
        queryKey: keys.plans('admin', scope === 'day' ? date : 'all'),
        queryFn: () => plansApi.list(scope === 'day' ? { date } : {}),
    });
    const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
    const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list });
    const productOptions = useMemo(() => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })), [products.data]);
    const orderOptions = useMemo(() => (orders.data ?? [])
        .filter((o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED')
        .map((o) => ({
        value: String(o.id),
        label: `№${o.trackingNumberIn ?? o.id} · ${o.productName ?? ''} · ${o.quantity ?? 0} шт`,
    })), [orders.data]);
    const update = useAction(({ id, dto }) => plansApi.update(id, dto), { invalidate: [['plans'], keys.orders], success: 'Збережено' });
    const patch = useAction(({ id, field, value }) => adminApi.patch('date-plans', id, field, value), { invalidate: [['plans'], keys.orders, ['journal']], success: 'Збережено' });
    const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
    const peopleOptions = useMemo(() => (people.data ?? []).map((person) => ({
        value: person.id,
        label: person.active ? person.name : `${person.name} (неактивний)`,
    })), [people.data]);
    const remove = useDelete(plansApi.remove, { invalidate: [['plans'], keys.orders], what: 'завдання' });
    const columns = [
        {
            key: 'planDate',
            label: 'Дата',
            editor: { type: 'date' },
            render: (p) => formatDate(p.planDate),
        },
        {
            key: 'status',
            label: 'Робота',
            render: (p) => _jsx(WorkBadge, { status: p.status }),
            editor: { type: 'select', options: OPERATION_OPTIONS },
        },
        {
            key: 'productId',
            label: 'Продукт',
            value: (p) => (p.productId ? String(p.productId) : null),
            render: (p) => p.productName ?? '—',
            editor: { type: 'select', options: productOptions },
        },
        {
            key: 'orderRequestId',
            label: 'Замовлення',
            value: (p) => (p.orderRequestId ? String(p.orderRequestId) : null),
            render: (p) => p.orderRequestId ? (_jsxs(Group, { gap: 6, wrap: "nowrap", children: [_jsxs(Text, { size: "sm", children: ["\u2116", p.trackingNumberIn ?? p.orderRequestId] }), p.rework && _jsx(Badge, { size: "xs", color: "orange", variant: "light", tt: "none", children: "\u043F\u0435\u0440\u0435\u0440\u043E\u0431\u043A\u0430" })] })) : (_jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            editor: { type: 'select', options: orderOptions, clearable: true },
        },
        { key: 'quantity', label: 'План', editor: { type: 'number', min: 1 }, align: 'right' },
        {
            key: 'actualQuantity',
            label: 'Факт',
            editor: { type: 'number', min: 0 },
            render: (p) => (p.actualQuantity == null ? _jsx(Text, { c: "dimmed", span: true, children: "\u2014" }) : String(p.actualQuantity)),
            align: 'right',
        },
        { key: 'boxId', label: 'Коробка', hideOnMobile: true, hidden: true, editor: { type: 'number', min: 1 } },
        {
            key: 'state',
            label: 'Стан',
            value: (p) => (p.completed ? 'DONE' : p.started ? 'IN_PROGRESS' : 'WAITING'),
            render: planState,
            searchable: false,
            editor: { type: 'select', options: STATE_OPTIONS },
        },
        {
            key: 'assigneeId',
            label: 'Виконавець',
            value: (p) => p.startedByUserId ?? null,
            render: (p) => (p.startedBy ? _jsx(Text, { size: "sm", children: p.startedBy }) : _jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            editor: { type: 'select', options: peopleOptions, clearable: true },
        },
        {
            key: 'startedAt',
            label: 'Почато',
            render: (p) => (p.startedAt ? formatDateTime(p.startedAt) : _jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            editor: (p) => (p.startedByUserId ? { type: 'datetime', clearable: !p.completedAt } : null),
            searchable: false,
            hideOnMobile: true,
        },
        {
            key: 'completedAt',
            label: 'Завершено',
            render: (p) => (p.completedAt ? formatDateTime(p.completedAt) : _jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            editor: (p) => (p.startedAt ? { type: 'datetime', clearable: true } : null),
            searchable: false,
            hideOnMobile: true,
        },
        {
            key: 'comment',
            hidden: true,
            label: 'Коментар',
            editor: { type: 'textarea' },
            render: (p) => p.comment ? (_jsx(Comment, { text: p.comment, maw: 280 })) : (_jsx(Text, { size: "sm", c: "dimmed", children: "\u2014" })),
            hideOnMobile: true,
        },
    ];
    const saveCell = (plan, key, value) => {
        // Fields the ordinary plan form does not have go through the admin correction endpoint.
        const adminField = ADMIN_FIELDS[key];
        if (adminField)
            return patch.run({ id: plan.id, field: adminField, value }).then(() => undefined);
        const dto = toSave(plan);
        if (key === 'productId' || key === 'orderRequestId')
            dto[key] = idOrNull(value);
        else
            dto[key] = value;
        return update.run({ id: plan.id, dto }).then(() => undefined);
    };
    const shiftDay = (offset) => setDate(dayjs(date).add(offset, 'day').format('YYYY-MM-DD'));
    return (_jsxs(_Fragment, { children: [_jsx(DaySummary, {}), _jsx(DataTable, { rows: plans.data, loading: plans.isLoading, error: plans.error, columns: columns, rowKey: (p) => p.id, tableId: "admin-plans", initialSort: { key: 'planDate', direction: 'desc' }, searchPlaceholder: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442, \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F, \u0432\u0438\u043A\u043E\u043D\u0430\u0432\u0435\u0446\u044C", onCellSave: saveCell, rowStyle: (p) => (p.completed ? { opacity: 0.6 } : undefined), rowActions: (p) => (_jsx(RowActions, { onEdit: () => setEditing(p), onDelete: () => remove(p.id, p.productName ?? undefined) })), toolbar: _jsxs(_Fragment, { children: [_jsx(SegmentedControl, { value: scope, onChange: (value) => setScope(value), data: [
                                { value: 'day', label: 'За день' },
                                { value: 'all', label: 'Усі' },
                            ] }), scope === 'day' && (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(Tooltip, { label: "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => shiftDay(-1), "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronLeft, { size: 16 }) }) }), _jsx(DateInput, { value: dayjs(date).toDate(), onChange: (value) => value && setDate(dayjs(value).format('YYYY-MM-DD')), valueFormat: "dd, DD MMM YYYY", w: 170 }), _jsx(Tooltip, { label: "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => shiftDay(1), "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronRight, { size: 16 }) }) })] })), _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u041D\u043E\u0432\u0435 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F" })] }) }), editing && (_jsx(PlanForm, { plan: editing === 'new' ? null : editing, defaultDate: date, products: productOptions, orders: orderOptions, onClose: () => setEditing(null) }))] }));
}
function PlanForm({ plan, defaultDate, products, orders, onClose, }) {
    const save = useAction((dto) => (plan ? plansApi.update(plan.id, dto) : plansApi.create(dto)), { invalidate: [['plans'], keys.orders], success: plan ? 'Завдання оновлено' : 'Завдання створено' });
    const form = useForm({
        initialValues: {
            planDate: dayjs(plan?.planDate ?? defaultDate).toDate(),
            productId: plan?.productId ? String(plan.productId) : null,
            orderRequestId: plan?.orderRequestId ? String(plan.orderRequestId) : null,
            quantity: (plan?.quantity ?? 1),
            comment: plan?.comment ?? '',
        },
        validate: {
            planDate: (value) => (value ? null : 'Вкажіть дату'),
            productId: (value) => (value ? null : 'Оберіть продукт'),
            quantity: (value) => (Number(value) > 0 ? null : 'Кількість має бути більше 0'),
        },
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: plan ? 'Редагування завдання' : 'Нове завдання', size: "lg", children: _jsx("form", { onSubmit: form.onSubmit(async (v) => {
                try {
                    await save.run({
                        planDate: toIsoDate(v.planDate),
                        productId: idOrNull(v.productId),
                        orderRequestId: idOrNull(v.orderRequestId),
                        quantity: Number(v.quantity),
                        comment: v.comment || null,
                    });
                    onClose();
                }
                catch {
                    /* shown */
                }
            }), children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(DateInput, { label: "\u0414\u0430\u0442\u0430", withAsterisk: true, valueFormat: "DD.MM.YYYY", ...form.getInputProps('planDate') }), _jsx(NumberInput, { label: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", withAsterisk: true, min: 1, ...form.getInputProps('quantity') })] }), _jsx(Select, { label: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442", withAsterisk: true, data: products, searchable: true, ...form.getInputProps('productId') }), _jsx(Select, { label: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F", description: "\u0414\u043B\u044F \u043F\u0435\u0440\u0435\u0440\u043E\u0431\u043A\u0438 \u043F\u043B\u0430\u0442 \u043A\u043B\u0456\u0454\u043D\u0442\u0430", data: orders, searchable: true, clearable: true, ...form.getInputProps('orderRequestId') }), _jsx(Textarea, { label: "\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440", autosize: true, minRows: 2, ...form.getInputProps('comment') }), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
