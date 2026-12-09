import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Badge, Button, Card, Chip, CloseButton, Divider, Group, Loader, Modal, NumberInput, ScrollArea, SegmentedControl, Select, SimpleGrid, Stack, Text, Textarea, TextInput, Tooltip, } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconHistory, IconPlus, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { Link, useSearchParams } from 'react-router';
import { keys, orderUpdateFrom, ordersApi, plansApi, productsApi } from '../api/endpoints';
import { Comment } from '../components/Comment';
import { DataTable } from '../components/DataTable';
import { OrderStatusBadge, PageHeader, RowActions } from '../components/common';
import { ORDER_STATUS_LABELS, WORK_COLORS, toOptions, workLabel } from '../lib/labels';
import { formatAs, formatDate, parseDate, toDateValue, toIsoDate } from '../lib/format';
import { useAction, useDelete } from '../lib/mutations';
import { OrderTiles, PeriodFilter, TrackLink } from './orders/OrderFilters';
import { CLOSED, inGroup, inPeriod } from './orders/orderGroups';
const STATUS_OPTIONS = toOptions(ORDER_STATUS_LABELS);
/** The comment field in the order forms: bold, like the comment in the table. */
const COMMENT_STYLES = { input: { fontWeight: 700 } };
const CLIENT_TYPE_LABELS = { PERSON: 'Фізична особа', COMPANY: 'Юридична особа' };
const CLIENT_TYPE_OPTIONS = toOptions(CLIENT_TYPE_LABELS);
/** The order's own dates, each also available as a column of its own. */
const DATE_COLUMNS = [
    ['shipmentDate', 'Відправлено нам'],
    ['receivedDate', 'Отримано'],
    ['startWorkDate', 'Початок роботи'],
    ['returnShipmentDate', 'Відправлено клієнту'],
];
const dash = (_jsx(Text, { size: "sm", c: "dimmed", span: true, children: "\u2014" }));
const mono = (value) => value === null ? (dash) : (_jsx(Text, { size: "sm", ff: "monospace", span: true, children: value }));
const idOrNull = (value) => (value === null || value === undefined || value === '' ? null : Number(value));
export default function OrdersPage() {
    const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list });
    const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
    const [filter, setFilter] = useState('active');
    const [group, setGroup] = useState(null);
    const [client, setClient] = useState(null);
    const [params, setParams] = useSearchParams();
    // /orders?client=<phone> (from the clients table) shows that client's orders, closed ones too.
    // The state follows the link while rendering; the effect below only takes the link off the URL.
    const clientParam = params.get('client');
    const [seenClientParam, setSeenClientParam] = useState(null);
    if (clientParam !== seenClientParam) {
        setSeenClientParam(clientParam);
        if (clientParam) {
            setClient({ phone: clientParam, name: null });
            setFilter('all');
        }
    }
    useEffect(() => {
        if (!clientParam)
            return;
        setParams((current) => {
            current.delete('client');
            return current;
        }, { replace: true });
    }, [clientParam, setParams]);
    const [period, setPeriod] = useState(null);
    const [editing, setEditing] = useState(null);
    // /orders?open=<id> (from the home page) opens that order's window once the list is loaded.
    const openId = Number(params.get('open')) || 0; // 0 also for a bad value (NaN never equals itself)
    const openKey = orders.data ? openId : 0;
    const [seenOpenKey, setSeenOpenKey] = useState(0);
    if (openKey !== seenOpenKey) {
        setSeenOpenKey(openKey);
        const order = openKey ? orders.data?.find((o) => o.id === openKey) : undefined;
        if (order)
            setEditing(order);
    }
    useEffect(() => {
        if (!openId || !orders.data)
            return;
        setParams((current) => {
            current.delete('open');
            return current;
        }, { replace: true });
    }, [openId, orders.data, setParams]);
    const productOptions = useMemo(() => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })), [products.data]);
    const counts = useMemo(() => {
        const result = {};
        for (const order of orders.data ?? [])
            result[order.status] = (result[order.status] ?? 0) + 1;
        return result;
    }, [orders.data]);
    const rows = useMemo(() => {
        let list = orders.data ?? [];
        if (filter === 'active')
            list = list.filter((o) => !CLOSED.includes(o.status));
        else if (filter !== 'all')
            list = list.filter((o) => o.status === filter);
        if (group)
            list = list.filter(inGroup[group]);
        if (client) {
            list = list.filter((o) => client.phone ? o.clientPhone === client.phone : (o.clientName ?? '') === (client.name ?? ''));
        }
        if (period)
            list = list.filter((o) => inPeriod(o, period));
        return list;
    }, [orders.data, filter, group, client, period]);
    // A tile or a client looks through every order, closed ones too.
    const showGroup = (value) => {
        setGroup(value);
        if (value)
            setFilter('all');
    };
    const showClient = (order) => {
        setClient({ phone: order.clientPhone, name: order.clientName });
        setFilter('all');
    };
    // One field changed in the table: load the whole order, change that field, send it all back.
    const updateField = useAction(async ({ order, key, value }) => {
        const details = await ordersApi.get(order.id);
        const dto = orderUpdateFrom(details);
        if (key === 'productId')
            dto.productId = idOrNull(value);
        else if (key === 'contactName' || key === 'contactPhone')
            dto[key] = String(value ?? '').trim(); // '' clears
        else
            dto[key] = value;
        return ordersApi.update(order.id, dto);
    }, { invalidate: [keys.orders, ['plans']], success: 'Збережено' });
    const remove = useDelete(ordersApi.remove, { invalidate: [keys.orders], what: 'замовлення' });
    // Five columns: what was ordered, who ordered it, where it is, when it moved, how it went back.
    // Status and the outgoing waybill change most often, so they are edited in place; the rest in the form.
    const columns = [
        {
            key: 'trackingNumberIn',
            label: 'Замовлення',
            hideOnMobile: true, // the waybill is the card title, the product has its own row there
            render: (o) => (_jsxs(Stack, { gap: 2, maw: 300, align: "flex-start", children: [_jsxs(Group, { gap: 2, wrap: "nowrap", children: [_jsx(OrderLink, { order: o, onOpen: setEditing }), _jsx(TrackLink, { ttn: o.trackingNumberIn })] }), _jsx(OrderWhat, { order: o })] })),
        },
        {
            key: 'product',
            label: 'Продукт',
            hideOnDesktop: true,
            value: (o) => `${o.productName ?? ''} ${o.description ?? ''}`,
            render: (o) => _jsx(OrderWhat, { order: o }),
        },
        {
            key: 'clientName',
            label: 'Клієнт',
            render: (o) => o.clientName || o.clientPhone ? (_jsxs(Stack, { gap: 0, children: [_jsx(Anchor, { component: "button", type: "button", size: "sm", c: "var(--mantine-color-text)", title: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0432\u0441\u0456 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F \u043A\u043B\u0456\u0454\u043D\u0442\u0430", onClick: () => showClient(o), ta: "left", children: o.clientName || o.clientPhone }), o.clientName && o.clientPhone && (_jsx(Text, { size: "xs", c: "dimmed", children: o.clientPhone })), (o.contactName || o.contactPhone) && (_jsxs(Text, { size: "xs", c: "dimmed", children: ["\u041A\u043E\u043D\u0442\u0430\u043A\u0442: ", [o.contactName, o.contactPhone].filter(Boolean).join(', ')] }))] })) : (_jsx(Text, { size: "sm", c: "dimmed", children: "\u041D\u0435 \u0432\u043A\u0430\u0437\u0430\u043D\u043E" })),
            value: (o) => `${o.clientName ?? ''} ${o.clientPhone ?? ''} ${o.contactName ?? ''} ${o.contactPhone ?? ''}`,
        },
        {
            key: 'status',
            label: 'Статус',
            editor: { type: 'select', options: STATUS_OPTIONS },
            render: (o) => _jsx(OrderStatusBadge, { status: o.status, active: o.activeOperationStatus }),
        },
        {
            key: 'path',
            label: 'Шлях',
            value: (o) => o.shipmentDate,
            searchable: false,
            render: (o) => _jsx(OrderPath, { order: o }),
        },
        {
            key: 'trackingNumberOut',
            label: 'ТТН вихідна',
            editor: { type: 'number', min: 0 },
            render: (o) => o.trackingNumberOut ? (_jsxs(Group, { gap: 2, wrap: "nowrap", children: [_jsx(Text, { size: "sm", ff: "monospace", children: o.trackingNumberOut }), _jsx(TrackLink, { ttn: o.trackingNumberOut })] })) : (_jsx(Text, { size: "sm", c: "dimmed", children: "\u2014" })),
        },
        // Every other field of the order, one per column: off until switched on in the "Колонки" menu.
        { key: 'id', label: 'ID', hidden: true, hideOnMobile: true, render: (o) => mono(o.id) },
        {
            key: 'ttnIn',
            label: 'ТТН вхідна',
            hidden: true,
            hideOnMobile: true,
            value: (o) => o.trackingNumberIn,
            render: (o) => (_jsxs(Group, { gap: 2, wrap: "nowrap", children: [mono(o.trackingNumberIn), _jsx(TrackLink, { ttn: o.trackingNumberIn })] })),
        },
        {
            key: 'productId',
            label: 'Продукт',
            hidden: true,
            hideOnMobile: true,
            value: (o) => o.productId,
            sortable: false,
            editor: { type: 'select', options: productOptions, clearable: true },
            render: (o) => o.productName ?? dash,
        },
        { key: 'quantity', label: 'Кількість', align: 'right', hidden: true, hideOnMobile: true, editor: { type: 'number', min: 1 } },
        {
            key: 'description',
            label: 'Коментар',
            hidden: true,
            hideOnMobile: true,
            editor: { type: 'textarea' },
            render: (o) => (o.description ? _jsx(Comment, { text: o.description, maw: 300 }) : dash),
        },
        { key: 'clientOnly', label: "Ім'я клієнта", hidden: true, hideOnMobile: true, value: (o) => o.clientName },
        { key: 'clientPhone', label: 'Телефон клієнта', hidden: true, hideOnMobile: true },
        {
            key: 'clientType',
            label: 'Тип клієнта',
            hidden: true,
            hideOnMobile: true,
            value: (o) => (o.clientType ? CLIENT_TYPE_LABELS[o.clientType] : null),
            render: (o) => (o.clientType ? CLIENT_TYPE_LABELS[o.clientType] : dash),
        },
        { key: 'contactName', label: 'Контактна особа', hidden: true, hideOnMobile: true, editor: { type: 'text' } },
        { key: 'contactPhone', label: 'Телефон контактної особи', hidden: true, hideOnMobile: true, editor: { type: 'text' } },
        {
            key: 'activeOperationStatus',
            label: 'Зараз виконується',
            hidden: true,
            hideOnMobile: true,
            render: (o) => (o.activeOperationStatus ? workLabel(o.activeOperationStatus) : dash),
        },
        ...DATE_COLUMNS.map(([key, label]) => ({
            key,
            label,
            hidden: true,
            hideOnMobile: true,
            searchable: false,
            editor: { type: 'date', clearable: key !== 'shipmentDate' && key !== 'receivedDate' },
            render: (o) => (o[key] ? formatDate(o[key]) : dash),
        })),
    ];
    const chips = [
        { value: 'active', label: 'Активні', count: (orders.data ?? []).filter((o) => !CLOSED.includes(o.status)).length },
        ...STATUS_OPTIONS.filter((option) => counts[option.value]).map((option) => ({
            value: option.value,
            label: option.label,
            count: counts[option.value],
        })),
        { value: 'all', label: 'Усі', count: orders.data?.length },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(PageHeader, { title: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F", description: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F \u043A\u043B\u0456\u0454\u043D\u0442\u0456\u0432 \u043D\u0430 \u043A\u0430\u0441\u0442\u043E\u043C\u0456\u0437\u0430\u0446\u0456\u044E \u043F\u043B\u0430\u0442", actions: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u041D\u043E\u0432\u0435 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F" }) }), _jsx(OrderTiles, { orders: orders.data ?? [], value: group, onChange: showGroup }), _jsx(ScrollArea, { type: "never", mb: "md", children: _jsx(Chip.Group, { value: filter, onChange: (value) => setFilter(value), children: _jsx(Group, { gap: "xs", wrap: "nowrap", children: chips.map((chip) => (_jsxs(Chip, { value: chip.value, variant: "light", size: "sm", children: [chip.label, chip.count !== undefined && (_jsx(Text, { span: true, c: "dimmed", ml: 6, size: "xs", children: chip.count }))] }, chip.value))) }) }) }), _jsx(DataTable, { rows: orders.data ? rows : undefined, loading: orders.isLoading, error: orders.error, columns: columns, rowKey: (o) => o.id, tableId: "orders", cardTitle: (o) => _jsx(OrderLink, { order: o, onOpen: setEditing }), initialSort: { key: 'trackingNumberIn', direction: 'desc' }, searchPlaceholder: "\u0422\u0422\u041D, \u043A\u043B\u0456\u0454\u043D\u0442, \u0442\u0435\u043B\u0435\u0444\u043E\u043D, \u043F\u0440\u043E\u0434\u0443\u043A\u0442", toolbar: _jsxs(_Fragment, { children: [client && (_jsx(Button, { variant: "light", rightSection: _jsx(CloseButton, { size: "xs", component: "span", "aria-label": "\u0423\u0441\u0456 \u043A\u043B\u0456\u0454\u043D\u0442\u0438" }), onClick: () => setClient(null), children: client.name || orders.data?.find((o) => o.clientPhone === client.phone)?.clientName || client.phone })), _jsx(PeriodFilter, { value: period, onChange: setPeriod })] }), onCellSave: (order, key, value) => updateField.run({ order, key, value }).then(() => undefined), rowActions: (o) => (_jsx(RowActions, { onEdit: () => setEditing(o), onDelete: () => remove(o.id, `№${o.trackingNumberIn ?? o.id}`) })) }), editing === 'new' && _jsx(OrderCreateForm, { products: productOptions, onClose: () => setEditing(null) }), editing && editing !== 'new' && (_jsx(OrderEditForm, { order: editing, products: productOptions, onClose: () => setEditing(null), onDelete: async () => {
                    if (await remove(editing.id, `№${editing.trackingNumberIn ?? editing.id}`))
                        setEditing(null);
                } }))] }));
}
/** The order number; a click opens the order's window, as in the old program. */
function OrderLink({ order, onOpen }) {
    return (_jsxs(Anchor, { component: "button", type: "button", size: "sm", fw: 700, ff: "monospace", onClick: () => onOpen(order), children: ["\u2116", order.trackingNumberIn ?? order.id] }));
}
/** Boxes of the order and the work done on each: what, who, and whether it is finished. */
function OrderBoxes({ orderId }) {
    const plans = useQuery({
        queryKey: keys.plans('order', orderId),
        queryFn: () => plansApi.list({ orderRequestIds: [orderId] }),
        staleTime: 0,
    });
    const boxes = useMemo(() => {
        const groups = new Map();
        const sorted = [...(plans.data ?? [])].sort((a, b) => a.planDate.localeCompare(b.planDate) || a.id - b.id);
        for (const plan of sorted) {
            const box = plan.boxId ?? plan.id;
            groups.set(box, [...(groups.get(box) ?? []), plan]);
        }
        return [...groups.entries()];
    }, [plans.data]);
    return (_jsxs(Stack, { gap: "xs", children: [_jsx(Divider, { label: "\u041A\u043E\u0440\u043E\u0431\u043A\u0438 \u0442\u0430 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0457", labelPosition: "left" }), plans.isLoading ? (_jsx(Group, { justify: "center", py: "xs", children: _jsx(Loader, { size: "sm" }) })) : plans.error ? (_jsx(Text, { size: "sm", c: "red", children: plans.error.message })) : boxes.length === 0 ? (_jsx(Text, { size: "sm", c: "dimmed", children: "\u0417\u0430\u0432\u0434\u0430\u043D\u044C \u043F\u043E \u0446\u044C\u043E\u043C\u0443 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044E \u0449\u0435 \u043D\u0435 \u0431\u0443\u043B\u043E" })) : (_jsx(SimpleGrid, { cols: { base: 1, sm: boxes.length > 1 ? 2 : 1 }, spacing: "xs", children: boxes.map(([box, items]) => (_jsxs(Card, { withBorder: true, radius: "md", padding: "sm", children: [_jsxs(Text, { size: "sm", fw: 600, mb: 6, children: ["\u041A\u043E\u0440\u043E\u0431\u043A\u0430 ", box] }), _jsx(Stack, { gap: 6, children: items.map((plan) => (_jsxs(Group, { gap: "xs", wrap: "nowrap", justify: "space-between", children: [_jsxs(Group, { gap: "xs", wrap: "nowrap", miw: 0, children: [_jsx(Badge, { variant: "light", radius: "sm", tt: "none", w: 104, color: WORK_COLORS[plan.status ?? ''] ?? 'gray', style: { flex: 'none' }, children: workLabel(plan.status) }), _jsx(Text, { size: "sm", truncate: true, c: plan.startedBy ? undefined : 'dimmed', children: plan.startedBy ?? 'Не виконувалась' })] }), _jsx(PlanState, { plan: plan })] }, plan.id))) })] }, box))) }))] }));
}
function PlanState({ plan }) {
    const amount = plan.actualQuantity ?? plan.quantity;
    const [label, color] = plan.completed
        ? [`Готово ${formatAs(plan.completedAt, 'DD.MM HH:mm', '')}`.trim(), 'teal']
        : plan.started
            ? ['В роботі', 'slate']
            : ['Очікує', 'dimmed'];
    return (_jsxs(Text, { size: "xs", c: color, style: { flex: 'none', whiteSpace: 'nowrap' }, children: [label, amount != null && (_jsxs(Text, { span: true, c: "dimmed", children: [' ', "\u00B7 ", amount, " \u0448\u0442"] }))] }));
}
/** Product × quantity, and the note under it. */
function OrderWhat({ order }) {
    return (_jsxs(_Fragment, { children: [_jsxs(Text, { size: "sm", children: [order.productName ?? (_jsx(Text, { span: true, c: "dimmed", children: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442 \u043D\u0435 \u0432\u043A\u0430\u0437\u0430\u043D\u043E" })), order.quantity != null && (_jsxs(Text, { span: true, c: "dimmed", children: [' ', "\u00D7 ", order.quantity] }))] }), order.description && _jsx(Comment, { text: order.description, maw: 300 })] }));
}
const PATH_STEPS = [
    { key: 'shipmentDate', label: 'Відправлено нам' },
    { key: 'receivedDate', label: 'Отримано' },
    { key: 'returnShipmentDate', label: 'Відправлено клієнту' },
];
/** The three dates on one line: sent to us → received → sent back. The year shows only when it is not this one. */
function OrderPath({ order }) {
    const thisYear = dayjs().year();
    return (_jsx(Group, { gap: 6, wrap: "nowrap", children: PATH_STEPS.map((step, index) => {
            const value = order[step.key];
            const date = parseDate(value);
            return (_jsxs(Group, { gap: 6, wrap: "nowrap", children: [index > 0 && (_jsx(Text, { size: "xs", c: "dimmed", children: "\u2192" })), _jsx(Tooltip, { label: `${step.label}: ${date ? formatDate(value) : 'ще ні'}`, withArrow: true, children: _jsx(Text, { size: "sm", c: date ? undefined : 'dimmed', style: { fontVariantNumeric: 'tabular-nums' }, children: date ? date.format(date.year() === thisYear ? 'DD.MM' : 'DD.MM.YY') : '—' }) })] }, step.key));
        }) }));
}
function ClientFields({ form }) {
    const [looking, setLooking] = useState(false);
    // When a known phone is typed, fill in the client's name.
    const lookup = async () => {
        const phone = form.values.clientPhone.replace(/[\s()-]/g, '');
        if (phone.length < 10)
            return;
        setLooking(true);
        const client = await ordersApi.lookupClient(phone);
        setLooking(false);
        if (client) {
            form.setFieldValue('clientLastName', client.lastName ?? '');
            form.setFieldValue('clientFirstName', client.firstName ?? '');
            form.setFieldValue('clientSecondName', client.secondName ?? '');
            if (client.clientType)
                form.setFieldValue('clientType', client.clientType);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsx(Divider, { label: "\u041A\u043B\u0456\u0454\u043D\u0442", labelPosition: "left" }), _jsx(SegmentedControl, { data: CLIENT_TYPE_OPTIONS, ...form.getInputProps('clientType') }), _jsx(TextInput, { label: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D", inputMode: "tel", placeholder: "380\u2026", rightSection: looking ? _jsx(Loader, { size: 14 }) : null, ...form.getInputProps('clientPhone'), onBlur: () => void lookup() }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 3 }, children: [_jsx(TextInput, { label: "\u041F\u0440\u0456\u0437\u0432\u0438\u0449\u0435", ...form.getInputProps('clientLastName') }), _jsx(TextInput, { label: "\u0406\u043C'\u044F", ...form.getInputProps('clientFirstName') }), _jsx(TextInput, { label: "\u041F\u043E \u0431\u0430\u0442\u044C\u043A\u043E\u0432\u0456", ...form.getInputProps('clientSecondName') })] }), _jsx(Divider, { label: "\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u0430 \u043E\u0441\u043E\u0431\u0430", labelPosition: "left" }), _jsx(Text, { size: "xs", c: "dimmed", mt: -8, children: "\u042F\u043A\u0449\u043E \u043F\u043E\u0441\u0438\u043B\u043A\u0443 \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043B\u044F\u0454 \u0430\u0431\u043E \u0437\u0430\u0431\u0438\u0440\u0430\u0454 \u043D\u0435 \u0441\u0430\u043C \u0437\u0430\u043C\u043E\u0432\u043D\u0438\u043A." }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(TextInput, { label: "\u0406\u043C'\u044F", ...form.getInputProps('contactName') }), _jsx(TextInput, { label: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D", inputMode: "tel", placeholder: "380\u2026", ...form.getInputProps('contactPhone') })] })] }));
}
function OrderCreateForm({ products, onClose }) {
    const isPhone = useMediaQuery('(max-width: 36em)');
    const save = useAction(ordersApi.create, { invalidate: [keys.orders], success: 'Замовлення створено' });
    const form = useForm({
        initialValues: {
            trackingNumberIn: '',
            shipmentDate: new Date(),
            quantity: 1,
            productId: null,
            description: '',
            clientPhone: '',
            clientLastName: '',
            clientFirstName: '',
            clientSecondName: '',
            clientType: 'PERSON',
            contactName: '',
            contactPhone: '',
        },
        validate: {
            trackingNumberIn: (value) => (value ? null : 'Вкажіть номер ТТН'),
            quantity: (value) => (Number(value) > 0 ? null : 'Кількість має бути більше 0'),
        },
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: "\u041D\u043E\u0432\u0435 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F", size: "lg", fullScreen: isPhone, children: _jsx("form", { onSubmit: form.onSubmit(async (v) => {
                try {
                    await save.run({
                        trackingNumberIn: Number(v.trackingNumberIn),
                        shipmentDate: toIsoDate(v.shipmentDate),
                        quantity: Number(v.quantity),
                        productId: idOrNull(v.productId),
                        description: v.description || null,
                        clientPhone: v.clientPhone.replace(/[\s()-]/g, '') || null,
                        clientLastName: v.clientLastName || null,
                        clientFirstName: v.clientFirstName || null,
                        clientSecondName: v.clientSecondName || null,
                        clientType: v.clientType,
                        contactName: v.contactName.trim() || null,
                        contactPhone: v.contactPhone.replace(/[\s()-]/g, '') || null,
                    });
                    onClose();
                }
                catch {
                    /* shown */
                }
            }), children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(NumberInput, { label: "\u0422\u0422\u041D \u0432\u0445\u0456\u0434\u043D\u0430", withAsterisk: true, hideControls: true, allowDecimal: false, ...form.getInputProps('trackingNumberIn') }), _jsx(DateInput, { label: "\u0414\u0430\u0442\u0430 \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043D\u044F \u043D\u0430\u043C", valueFormat: "DD.MM.YYYY", ...form.getInputProps('shipmentDate') }), _jsx(Select, { label: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442", data: products, searchable: true, clearable: true, ...form.getInputProps('productId') }), _jsx(NumberInput, { label: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", withAsterisk: true, min: 1, ...form.getInputProps('quantity') })] }), _jsx(Textarea, { label: "\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440", autosize: true, minRows: 2, styles: COMMENT_STYLES, ...form.getInputProps('description') }), _jsx(ClientFields, { form: form }), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438" })] })] }) }) }));
}
function OrderEditForm({ order, products, onClose, onDelete, }) {
    const isPhone = useMediaQuery('(max-width: 36em)');
    const details = useQuery({ queryKey: keys.order(order.id), queryFn: () => ordersApi.get(order.id), staleTime: 0 });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: `Замовлення №${order.trackingNumberIn ?? order.id}`, size: "xl", fullScreen: isPhone, children: details.isLoading || !details.data ? (_jsx(Group, { justify: "center", py: "xl", children: details.error ? _jsx(Text, { c: "red", children: details.error.message }) : _jsx(Loader, {}) })) : (_jsxs(Stack, { children: [_jsx(OrderBoxes, { orderId: order.id }), _jsx(OrderEditFields, { initial: orderUpdateFrom(details.data), order: order, products: products, onClose: onClose, onDelete: onDelete })] })) }));
}
const dateOrNull = (value) => toDateValue(value);
function OrderEditFields({ initial, order, products, onClose, onDelete, }) {
    const ttn = order.trackingNumberIn ?? order.trackingNumberOut;
    const save = useAction((dto) => ordersApi.update(order.id, dto), {
        invalidate: [keys.orders, ['plans']],
        success: 'Замовлення збережено',
    });
    const form = useForm({
        initialValues: {
            status: initial.status,
            productId: initial.productId ? String(initial.productId) : null,
            quantity: (initial.quantity ?? 1),
            shipmentDate: dateOrNull(initial.shipmentDate),
            receivedDate: dateOrNull(initial.receivedDate),
            startWorkDate: dateOrNull(initial.startWorkDate),
            returnShipmentDate: dateOrNull(initial.returnShipmentDate),
            trackingNumberOut: (initial.trackingNumberOut ?? ''),
            addressToDelivery: initial.addressToDelivery ?? '',
            description: initial.description ?? '',
            clientPhone: initial.clientPhone ?? '',
            clientLastName: initial.clientLastName ?? '',
            clientFirstName: initial.clientFirstName ?? '',
            clientSecondName: initial.clientSecondName ?? '',
            clientType: (initial.clientType ?? 'PERSON'),
            contactName: initial.contactName ?? '',
            contactPhone: initial.contactPhone ?? '',
        },
    });
    return (_jsx("form", { onSubmit: form.onSubmit(async (v) => {
            try {
                await save.run({
                    status: v.status ?? null,
                    productId: idOrNull(v.productId),
                    quantity: Number(v.quantity) || 1,
                    shipmentDate: toIsoDate(v.shipmentDate),
                    receivedDate: toIsoDate(v.receivedDate),
                    startWorkDate: toIsoDate(v.startWorkDate),
                    returnShipmentDate: toIsoDate(v.returnShipmentDate),
                    trackingNumberOut: v.trackingNumberOut === '' ? null : Number(v.trackingNumberOut),
                    addressToDelivery: v.addressToDelivery || null,
                    description: v.description || null,
                    clientPhone: v.clientPhone.replace(/[\s()-]/g, '') || null,
                    clientLastName: v.clientLastName,
                    clientFirstName: v.clientFirstName,
                    clientSecondName: v.clientSecondName,
                    clientType: v.clientType,
                    contactName: v.contactName.trim(),
                    contactPhone: v.contactPhone.replace(/[\s()-]/g, ''),
                });
                onClose();
            }
            catch {
                /* shown */
            }
        }), children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, sm: 3 }, children: [_jsx(Select, { label: "\u0421\u0442\u0430\u0442\u0443\u0441", data: STATUS_OPTIONS, allowDeselect: false, ...form.getInputProps('status') }), _jsx(Select, { label: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442", data: products, searchable: true, clearable: true, ...form.getInputProps('productId') }), _jsx(NumberInput, { label: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", min: 1, ...form.getInputProps('quantity') })] }), _jsx(Divider, { label: "\u0414\u0430\u0442\u0438", labelPosition: "left" }), _jsxs(SimpleGrid, { cols: { base: 2, sm: 4 }, children: [_jsx(DateInput, { label: "\u0412\u0456\u0434\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u043D\u0430\u043C", valueFormat: "DD.MM.YYYY", clearable: true, ...form.getInputProps('shipmentDate') }), _jsx(DateInput, { label: "\u041E\u0442\u0440\u0438\u043C\u0430\u043D\u043E", valueFormat: "DD.MM.YYYY", clearable: true, ...form.getInputProps('receivedDate') }), _jsx(DateInput, { label: "\u041F\u043E\u0447\u0430\u0442\u043E\u043A \u0440\u043E\u0431\u043E\u0442\u0438", valueFormat: "DD.MM.YYYY", clearable: true, ...form.getInputProps('startWorkDate') }), _jsx(DateInput, { label: "\u0412\u0456\u0434\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u043A\u043B\u0456\u0454\u043D\u0442\u0443", valueFormat: "DD.MM.YYYY", clearable: true, ...form.getInputProps('returnShipmentDate') })] }), _jsx(Divider, { label: "\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0430", labelPosition: "left" }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(NumberInput, { label: "\u0422\u0422\u041D \u0432\u0438\u0445\u0456\u0434\u043D\u0430", hideControls: true, allowDecimal: false, rightSection: _jsx(TrackLink, { ttn: form.values.trackingNumberOut || null }), ...form.getInputProps('trackingNumberOut') }), _jsx(TextInput, { label: "\u0410\u0434\u0440\u0435\u0441\u0430 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0438", ...form.getInputProps('addressToDelivery') })] }), _jsx(Textarea, { label: "\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440", autosize: true, minRows: 2, styles: COMMENT_STYLES, ...form.getInputProps('description') }), _jsx(ClientFields, { form: form }), _jsxs(Group, { justify: "space-between", mt: "sm", gap: "xs", children: [_jsxs(Group, { gap: "xs", children: [ttn && (_jsx(Button, { variant: "subtle", leftSection: _jsx(IconHistory, { size: 16 }), component: Link, to: `/board-history?ttn=${ttn}`, children: "\u0406\u0441\u0442\u043E\u0440\u0456\u044F \u043F\u043B\u0430\u0442" })), _jsx(Button, { variant: "subtle", color: "red", leftSection: _jsx(IconTrash, { size: 16 }), onClick: onDelete, children: "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438" })] }), _jsxs(Group, { gap: "xs", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] })] }) }));
}
