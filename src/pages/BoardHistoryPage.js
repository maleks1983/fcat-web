import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Anchor, Badge, Button, Card, Grid, Group, ScrollArea, SegmentedControl, SimpleGrid, Stack, Table, Text, TextInput, Timeline, Title, } from '@mantine/core';
import { IconArrowRight, IconBox, IconCircleCheck, IconCircleDashed, IconCpu, IconReplace, IconSearch, } from '@tabler/icons-react';
import { boardsApi } from '../api/endpoints';
import { DataTable } from '../components/DataTable';
import { OrderStatusBadge, PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { formatDate, formatDateTime } from '../lib/format';
import { mcuType, workLabel } from '../lib/labels';
const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
export default function BoardHistoryPage() {
    // ?ttn=… (from an order's window) or ?serial=… (from the warehouse) opens that history straight away.
    const [params] = useSearchParams();
    const ttn = params.get('ttn');
    const serial = params.get('serial');
    const initial = ttn ? { mode: 'tracking', value: ttn } : serial ? { mode: 'serial', value: serial } : null;
    const [mode, setMode] = useState(initial?.mode ?? 'serial');
    const [input, setInput] = useState(initial?.value ?? '');
    const [submitted, setSubmitted] = useState(initial);
    const bySerial = submitted?.mode === 'serial' ? submitted.value : null;
    const history = useQuery({
        queryKey: ['boxes', 'history', submitted],
        queryFn: () => submitted.mode === 'serial'
            ? boardsApi.history({ serialNumber: submitted.value })
            : boardsApi.history({ trackingNumber: Number(submitted.value) }),
        enabled: Boolean(submitted?.value),
    });
    // After a replacement the old serial has no registration of its own: the swap still tells where it went.
    const replacements = useQuery({
        queryKey: ['boxes', 'replacements', bySerial],
        queryFn: () => boardsApi.replacements(bySerial),
        enabled: Boolean(bySerial),
    });
    const items = useMemo(() => history.data ?? [], [history.data]);
    const selected = bySerial ? (items.find((item) => same(item.serialNumber, bySerial)) ?? items[0]) : undefined;
    const others = useMemo(() => (selected ? items.filter((item) => !same(item.serialNumber, selected.serialNumber)) : items), [items, selected]);
    const open = (next) => {
        setMode(next.mode);
        setInput(next.value);
        setSubmitted(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const search = (event) => {
        event.preventDefault();
        const value = input.trim();
        if (value)
            setSubmitted({ mode, value });
    };
    const loading = history.isLoading || replacements.isLoading;
    const nothing = !loading && items.length === 0 && (replacements.data ?? []).length === 0;
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: "\u0406\u0441\u0442\u043E\u0440\u0456\u044F \u043F\u043B\u0430\u0442", description: "\u0423\u0441\u0435, \u0449\u043E \u0432\u0456\u0434\u0431\u0443\u0432\u0430\u043B\u043E\u0441\u044F \u0437 \u043F\u043B\u0430\u0442\u043E\u044E: \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430, \u043A\u043E\u0440\u043E\u0431\u043A\u0430, \u0437\u0430\u043C\u0456\u043D\u0438, \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F" }), _jsx(Card, { withBorder: true, padding: "md", children: _jsx("form", { onSubmit: search, children: _jsxs(Group, { gap: "sm", wrap: "wrap", align: "flex-end", children: [_jsx(SegmentedControl, { value: mode, onChange: (value) => setMode(value), data: [
                                    { value: 'serial', label: 'Серійний номер' },
                                    { value: 'tracking', label: 'ТТН замовлення' },
                                ] }), _jsx(TextInput, { placeholder: mode === 'serial' ? 'Відскануйте або введіть номер' : 'Номер ТТН', leftSection: _jsx(IconSearch, { size: 16 }), value: input, onChange: (event) => setInput(event.currentTarget.value), onFocus: (event) => event.currentTarget.select(), inputMode: mode === 'tracking' ? 'numeric' : 'text', autoFocus: true, style: { flex: 1, minWidth: 220 }, size: "md" }), _jsx(Button, { type: "submit", size: "md", loading: history.isFetching, children: "\u0417\u043D\u0430\u0439\u0442\u0438" })] }) }) }), !submitted ? (_jsx(EmptyState, { icon: _jsx(IconCpu, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u0412\u0456\u0434\u0441\u043A\u0430\u043D\u0443\u0439\u0442\u0435 \u0441\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440 \u043F\u043B\u0430\u0442\u0438 \u0441\u043A\u0430\u043D\u0435\u0440\u043E\u043C \u0430\u0431\u043E \u0432\u0432\u0435\u0434\u0456\u0442\u044C \u0439\u043E\u0433\u043E \u0432\u0440\u0443\u0447\u043D\u0443" })) : history.error ? (_jsx(Text, { c: "red", children: history.error.message })) : nothing ? (_jsx(EmptyState, { icon: _jsx(IconSearch, { size: 28, color: "var(--mantine-color-dimmed)" }), text: "\u041D\u0456\u0447\u043E\u0433\u043E \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" })) : (_jsxs(Stack, { gap: "lg", children: [(replacements.data ?? []).length > 0 && (_jsx(Replacements, { items: replacements.data, onOpen: (serial) => open({ mode: 'serial', value: serial }) })), selected ? (_jsxs(Grid, { gutter: "lg", align: "stretch", children: [_jsx(Grid.Col, { span: { base: 12, lg: 7 }, children: _jsx(BoardCard, { board: selected, onOpenOrder: (value) => open({ mode: 'tracking', value }) }) }), _jsx(Grid.Col, { span: { base: 12, lg: 5 }, children: selected.registrationType?.toUpperCase() !== 'REWORK' && (_jsx(BoxCard, { serial: selected.serialNumber, onOpen: (serial) => open({ mode: 'serial', value: serial }) })) })] })) : (items[0] && _jsx(OrderCard, { board: items[0], count: items.length })), others.length > 0 && (_jsxs(Stack, { gap: "xs", children: [_jsx(Title, { order: 4, children: selected ? 'Інші плати цієї посилки' : 'Плати посилки' }), _jsx(BoardsTable, { boards: others, onOpen: (serial) => open({ mode: 'serial', value: serial }) })] }))] }))] }));
}
function BoardCard({ board, onOpenOrder }) {
    return (_jsxs(Card, { withBorder: true, padding: "lg", radius: "lg", h: "100%", children: [_jsxs(Group, { justify: "space-between", mb: "md", wrap: "nowrap", align: "flex-start", children: [_jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, children: "\u041F\u043B\u0430\u0442\u0430" }), _jsx(Title, { order: 3, ff: "monospace", children: board.serialNumber }), _jsx(Text, { size: "sm", c: "dimmed", children: board.productName ?? 'Продукт не вказано' })] }), _jsx(Badge, { size: "lg", color: board.registrationType === 'REWORK' ? 'orange' : 'teal', variant: "light", tt: "none", children: board.registrationType === 'REWORK' ? 'Переробка' : 'Нова' })] }), _jsxs(SimpleGrid, { cols: { base: 2, sm: 3 }, spacing: "sm", mb: "md", children: [_jsx(Info, { label: "\u041F\u0440\u043E\u0448\u0438\u0432\u043A\u0430", value: board.firmwareName }), _jsx(Info, { label: "\u041C\u0456\u043A\u0440\u043E\u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0435\u0440", value: mcuType(board.mcuName) ?? board.mcuName }), _jsx(Info, { label: "\u0421\u0442\u0430\u043D\u0446\u0456\u044F", value: board.stationName }), _jsx(Info, { label: "\u041F\u0440\u043E\u0448\u0438\u0442\u043E", value: formatDateTime(board.flashedAt) }), _jsx(Info, { label: "\u041A\u043E\u0440\u043E\u0431\u043A\u0430", value: board.boxId ?? board.boxNumber }), _jsx(Info, { label: "\u0422\u0438\u043F", value: board.registrationType === 'REWORK' ? 'Переробка' : 'Нова плата' })] }), board.orderRequestId && (_jsx(Card, { withBorder: true, radius: "md", padding: "sm", mb: "md", bg: "var(--mantine-color-default-hover)", children: _jsxs(Group, { justify: "space-between", gap: "xs", children: [_jsxs(Group, { gap: "xs", children: [_jsx(Text, { size: "sm", children: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F" }), board.trackingNumberIn ? (_jsxs(Anchor, { component: "button", type: "button", size: "sm", fw: 700, ff: "monospace", onClick: () => onOpenOrder(String(board.trackingNumberIn)), children: ["\u2116", board.trackingNumberIn] })) : (_jsxs(Text, { size: "sm", fw: 700, children: ["\u2116", board.orderRequestId] })), board.orderStatus && _jsx(OrderStatusBadge, { status: board.orderStatus })] }), board.trackingNumberOut && (_jsxs(Text, { size: "sm", c: "dimmed", children: ["\u0422\u0422\u041D \u043D\u0430\u0437\u0430\u0434: ", _jsx(Text, { span: true, ff: "monospace", children: board.trackingNumberOut })] }))] }) })), _jsx(Operations, { board: board })] }));
}
/** A search by waybill: the order the boards belong to. */
function OrderCard({ board, count }) {
    return (_jsxs(Card, { withBorder: true, padding: "lg", radius: "lg", children: [_jsxs(Group, { justify: "space-between", mb: "md", align: "flex-start", children: [_jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, children: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F" }), _jsxs(Title, { order: 3, ff: "monospace", children: ["\u2116", board.trackingNumberIn ?? board.orderRequestId] }), _jsxs(Text, { size: "sm", c: "dimmed", children: [board.productName ?? 'Продукт не вказано', " \u00B7 ", count, " \u043F\u043B\u0430\u0442"] })] }), _jsxs(Stack, { gap: 4, align: "flex-end", children: [board.orderStatus && _jsx(OrderStatusBadge, { status: board.orderStatus }), board.trackingNumberOut && (_jsxs(Text, { size: "sm", c: "dimmed", children: ["\u0422\u0422\u041D \u043D\u0430\u0437\u0430\u0434: ", _jsx(Text, { span: true, ff: "monospace", children: board.trackingNumberOut })] }))] })] }), _jsx(Operations, { board: board, title: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u0457 \u043F\u043E\u0441\u0438\u043B\u043A\u0438" })] }));
}
function Operations({ board, title = 'Операції' }) {
    if (!board.operations?.length)
        return null;
    return (_jsxs(_Fragment, { children: [_jsx(Text, { size: "sm", fw: 600, mb: "xs", children: title }), _jsx(Timeline, { bulletSize: 22, lineWidth: 2, active: board.operations.filter((op) => op.completed).length - 1, children: board.operations.map((op, index) => (_jsx(Timeline.Item, { bullet: op.completed ? _jsx(IconCircleCheck, { size: 14 }) : _jsx(IconCircleDashed, { size: 14 }), title: workLabel(op.operationStatus), children: _jsxs(Text, { size: "xs", c: "dimmed", children: [op.performedBy ?? 'не призначено', " \u00B7 ", formatDate(op.planDate), op.completedAt ? ` · завершено ${formatDateTime(op.completedAt)}` : ''] }) }, `${op.taskId}-${index}`))) })] }));
}
/** The box (box report of the flashing station) the board was packed in. */
function BoxCard({ serial, onOpen }) {
    const boxes = useQuery({
        queryKey: ['boxes', 'of', serial],
        queryFn: () => boardsApi.boxesOf(serial),
    });
    // The latest box wins: a board re-flashed later is packed again.
    const box = boxes.data?.[boxes.data.length - 1];
    if (boxes.isLoading)
        return _jsx(Card, { withBorder: true, radius: "lg", padding: "lg", h: "100%" });
    if (!box) {
        return (_jsx(Card, { withBorder: true, radius: "lg", padding: "lg", h: "100%", children: _jsxs(Group, { gap: "xs", c: "dimmed", children: [_jsx(IconBox, { size: 18 }), _jsx(Text, { size: "sm", children: "\u041F\u043B\u0430\u0442\u0430 \u043D\u0435 \u0432\u0445\u043E\u0434\u0438\u0442\u044C \u0434\u043E \u0436\u043E\u0434\u043D\u043E\u0433\u043E \u0437\u0432\u0456\u0442\u0443 \u043A\u043E\u0440\u043E\u0431\u043A\u0438" })] }) }));
    }
    const serials = box.serialNumbers ?? [];
    return (_jsxs(Card, { withBorder: true, radius: "lg", padding: "lg", h: "100%", children: [_jsxs(Group, { justify: "space-between", mb: "md", align: "flex-start", children: [_jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, children: "\u041A\u043E\u0440\u043E\u0431\u043A\u0430" }), _jsxs(Title, { order: 3, children: ["\u2116", box.boxNumber] })] }), _jsxs(Badge, { variant: "light", color: "gray", size: "lg", tt: "none", leftSection: _jsx(IconBox, { size: 14 }), children: [serials.length || box.quantity || 0, " \u043F\u043B\u0430\u0442"] })] }), _jsxs(SimpleGrid, { cols: 2, spacing: "sm", mb: "md", children: [_jsx(Info, { label: "\u0414\u0456\u0430\u043F\u0430\u0437\u043E\u043D", value: box.serialNumbersText, mono: true }), _jsx(Info, { label: "\u041F\u0440\u043E\u0448\u0438\u0432\u043A\u0430", value: box.firmwareName }), _jsx(Info, { label: "\u0425\u0442\u043E \u043F\u0440\u043E\u0448\u0438\u0432\u0430\u0432", value: box.performedBy }), _jsx(Info, { label: "\u0427\u0430\u0441", value: formatDateTime(box.createdAt) }), box.datePlanId && _jsx(Info, { label: "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F", value: `№${box.datePlanId}` })] }), serials.length > 1 && (_jsx(ScrollArea.Autosize, { mah: 180, type: "auto", offsetScrollbars: true, children: _jsx(Group, { gap: 6, children: serials.map((value) => same(value, serial) ? (_jsx(Badge, { variant: "filled", radius: "sm", tt: "none", ff: "monospace", children: value }, value)) : (_jsx(Badge, { variant: "default", radius: "sm", tt: "none", ff: "monospace", style: { cursor: 'pointer' }, onClick: () => onOpen(value), children: value }, value))) }) }))] }));
}
function Replacements({ items, onOpen }) {
    const serial = (value) => (_jsx(Anchor, { component: "button", type: "button", size: "sm", fw: 600, ff: "monospace", onClick: () => onOpen(value), children: value }));
    return (_jsxs(Card, { withBorder: true, radius: "lg", padding: "lg", style: { borderColor: 'var(--mantine-color-orange-4)' }, children: [_jsxs(Group, { gap: "xs", mb: "sm", children: [_jsx(IconReplace, { size: 18, color: "var(--mantine-color-orange-6)" }), _jsx(Title, { order: 4, children: "\u0417\u0430\u043C\u0456\u043D\u0438 \u043F\u043B\u0430\u0442\u0438" }), _jsx(Badge, { color: "orange", variant: "light", circle: true, children: items.length })] }), _jsx(ScrollArea, { type: "auto", children: _jsxs(Table, { verticalSpacing: "xs", highlightOnHover: true, className: "fit-table", "data-scroll": true, children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [_jsx(Table.Th, { children: "\u0414\u0430\u0442\u0430" }), _jsx(Table.Th, { children: "\u041F\u043B\u0430\u0442\u0430" }), _jsx(Table.Th, { children: "MCU" }), _jsx(Table.Th, { children: "\u041A\u043E\u0440\u043E\u0431\u043A\u0430" }), _jsx(Table.Th, { children: "\u0425\u0442\u043E" }), _jsx(Table.Th, { children: "\u0421\u0442\u0430\u043D\u0446\u0456\u044F" })] }) }), _jsx(Table.Tbody, { children: items.map((item, index) => (_jsxs(Table.Tr, { children: [_jsx(Table.Td, { children: formatDateTime(item.createdAt) }), _jsx(Table.Td, { children: _jsxs(Group, { gap: 6, wrap: "nowrap", children: [serial(item.oldSerial), _jsx(IconArrowRight, { size: 14, color: "var(--mantine-color-dimmed)" }), serial(item.newSerial)] }) }), _jsx(Table.Td, { children: _jsxs(Text, { size: "xs", ff: "monospace", c: "dimmed", children: [item.oldMcuId || '—', " \u2192 ", item.newMcuId || '—'] }) }), _jsx(Table.Td, { children: item.boxNumber ?? '—' }), _jsx(Table.Td, { children: item.performedBy || '—' }), _jsx(Table.Td, { children: item.stationName || '—' })] }, `${item.oldSerial}-${item.newSerial}-${index}`))) })] }) })] }));
}
function BoardsTable({ boards, onOpen }) {
    const columns = [
        {
            key: 'serialNumber',
            label: 'Серійний номер',
            hideOnMobile: true,
            render: (board) => (_jsx(Anchor, { component: "button", type: "button", size: "sm", fw: 600, ff: "monospace", onClick: () => onOpen(board.serialNumber), children: board.serialNumber })),
        },
        { key: 'firmwareName', label: 'Прошивка', value: (board) => board.firmwareName ?? board.firmwarePath },
        { key: 'mcuName', label: 'MCU', hideOnMobile: true, value: (board) => mcuType(board.mcuName) ?? board.mcuName },
        { key: 'stationName', label: 'Станція', hideOnMobile: true },
        { key: 'flashedAt', label: 'Прошито', render: (board) => formatDateTime(board.flashedAt) },
    ];
    return (_jsx(DataTable, { rows: boards, columns: columns, rowKey: (board) => `${board.serialNumber}-${board.flashedAt}`, cardTitle: (board) => (_jsx(Anchor, { component: "button", type: "button", fw: 700, ff: "monospace", onClick: () => onOpen(board.serialNumber), children: board.serialNumber })), initialSort: { key: 'serialNumber', direction: 'asc' }, searchPlaceholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440, \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430" }));
}
function Info({ label, value, mono }) {
    return (_jsxs(Stack, { gap: 0, miw: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", children: label }), _jsx(Text, { size: "sm", fw: 500, ff: mono ? 'monospace' : undefined, truncate: true, children: value === null || value === undefined || value === '' ? '—' : String(value) })] }));
}
