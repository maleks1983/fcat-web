import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { ActionIcon, Badge, Button, Group, Loader, Modal, Pagination, Select, Stack, Table, Text, TextInput, Tooltip, } from '@mantine/core';
import { IconArrowRight, IconKey, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { tablesApi } from '../../api/endpoints';
import { EditableValue } from '../../components/EditableValue';
import { useAction } from '../../lib/mutations';
import { confirmAction } from '../../lib/notify';
const PAGE_SIZE = 50;
const INVALIDATE = [['admin', 'tables']];
/**
 * Any table of the database, as it is: every column, every row. Cells change one at a time; the
 * database checks the value (type, links, uniqueness) and refuses what does not fit.
 */
export function TablesSection() {
    const [params, setParams] = useSearchParams();
    const table = params.get('t');
    const q = params.get('q') ?? '';
    const page = Number(params.get('p') ?? '1') || 1;
    const [adding, setAdding] = useState(false);
    const open = (next) => {
        const value = new URLSearchParams();
        const t = next.t === undefined ? table : next.t;
        if (t)
            value.set('t', t);
        if (next.q)
            value.set('q', next.q);
        if (next.p && next.p > 1)
            value.set('p', String(next.p));
        setParams(value);
    };
    const tables = useQuery({ queryKey: ['admin', 'tables'], queryFn: tablesApi.list });
    const rows = useQuery({
        queryKey: ['admin', 'tables', table, q, page],
        queryFn: () => tablesApi.rows(table, q, page - 1, PAGE_SIZE),
        enabled: Boolean(table),
        placeholderData: keepPreviousData,
    });
    const data = rows.data?.table === table ? rows.data : undefined;
    const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
    return (_jsxs(Stack, { gap: "md", children: [_jsxs(Group, { gap: "sm", align: "flex-end", wrap: "wrap", children: [_jsx(Select, { label: "\u0422\u0430\u0431\u043B\u0438\u0446\u044F", placeholder: "\u041E\u0431\u0435\u0440\u0456\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u044E", searchable: true, data: (tables.data ?? []).map((item) => ({ value: item.name, label: `${item.name} (${item.rows})` })), value: table, onChange: (value) => open({ t: value, q: '', p: 1 }), w: 320, nothingFoundMessage: "\u041D\u0435\u043C\u0430\u0454 \u0442\u0430\u043A\u043E\u0457 \u0442\u0430\u0431\u043B\u0438\u0446\u0456", rightSection: tables.isLoading ? _jsx(Loader, { size: 14 }) : undefined }), _jsx("form", { onSubmit: (event) => {
                            event.preventDefault();
                            const value = new FormData(event.currentTarget).get('q');
                            open({ q: String(value ?? '').trim(), p: 1 });
                        }, style: { flex: 1, minWidth: 220 }, children: _jsx(TextInput, { label: "\u041F\u043E\u0448\u0443\u043A \u0443 \u0431\u0443\u0434\u044C-\u044F\u043A\u043E\u043C\u0443 \u0441\u0442\u043E\u0432\u043F\u0446\u0456", placeholder: "\u0422\u0435\u043A\u0441\u0442, \u043D\u043E\u043C\u0435\u0440, id\u2026", leftSection: _jsx(IconSearch, { size: 16 }), name: "q", defaultValue: q, disabled: !table }, `${table}|${q}`) }), data && data.primaryKey.length > 0 && (_jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setAdding(true), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u0440\u044F\u0434\u043E\u043A" }))] }), !table ? (_jsx(Text, { c: "dimmed", size: "sm", children: "\u041E\u0431\u0435\u0440\u0456\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u044E \u0431\u0430\u0437\u0438 \u0434\u0430\u043D\u0438\u0445. \u0422\u0443\u0442 \u0432\u0438\u0434\u043D\u043E \u0439 \u043C\u043E\u0436\u043D\u0430 \u0437\u043C\u0456\u043D\u0438\u0442\u0438 \u0432\u0441\u0435 \u044F\u043A \u0454, \u0431\u0435\u0437 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u043E\u043A, \u044F\u043A\u0456 \u0440\u043E\u0431\u043B\u044F\u0442\u044C \u0440\u043E\u0431\u043E\u0447\u0456 \u0440\u043E\u0437\u0434\u0456\u043B\u0438: \u0431\u0430\u0437\u0430 \u0441\u0430\u043C\u0430 \u0432\u0456\u0434\u043C\u043E\u0432\u0438\u0442\u044C, \u044F\u043A\u0449\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F \u043D\u0435 \u043F\u0456\u0434\u0445\u043E\u0434\u0438\u0442\u044C \u0437\u0430 \u0442\u0438\u043F\u043E\u043C, \u0437\u0432'\u044F\u0437\u043A\u043E\u043C \u0447\u0438 \u0443\u043D\u0456\u043A\u0430\u043B\u044C\u043D\u0456\u0441\u0442\u044E." })) : rows.error ? (_jsx(Text, { c: "red", children: rows.error.message })) : !data ? (_jsx(Group, { justify: "center", py: "lg", children: _jsx(Loader, {}) })) : (_jsxs(_Fragment, { children: [_jsxs(Group, { justify: "space-between", gap: "xs", children: [_jsxs(Text, { size: "sm", c: "dimmed", children: ["\u0420\u044F\u0434\u043A\u0456\u0432: ", data.total, data.primaryKey.length === 0 && ' · у таблиці немає ключа, тому вона лише для перегляду'] }), rows.isFetching && _jsx(Loader, { size: "xs" })] }), _jsx(RowsTable, { data: data, onOpen: (t, value) => open({ t, q: value, p: 1 }) }), pages > 1 && _jsx(Pagination, { value: page, onChange: (p) => open({ q, p }), total: pages, size: "sm" }), adding && _jsx(AddRow, { data: data, onClose: () => setAdding(false) })] }))] }));
}
function RowsTable({ data, onOpen }) {
    const keyed = data.primaryKey.length > 0;
    const keyOf = (row) => Object.fromEntries(data.primaryKey.map((name) => [name, row[name] ?? '']));
    const save = useAction(({ row, column, value }) => tablesApi.update(data.table, keyOf(row), column.name, value), { invalidate: INVALIDATE, success: 'Збережено' });
    const remove = useAction((row) => tablesApi.remove(data.table, keyOf(row)), {
        invalidate: INVALIDATE,
        success: 'Рядок видалено',
    });
    if (data.rows.length === 0) {
        return (_jsx(Text, { c: "dimmed", size: "sm", children: "\u0420\u044F\u0434\u043A\u0456\u0432 \u043D\u0435\u043C\u0430\u0454" }));
    }
    return (_jsx(Table.ScrollContainer, { minWidth: 0, children: _jsxs(Table, { striped: true, highlightOnHover: true, withTableBorder: true, verticalSpacing: 4, fz: "xs", children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [data.columns.map((column) => (_jsx(Table.Th, { style: { whiteSpace: 'nowrap' }, children: _jsxs(Group, { gap: 4, wrap: "nowrap", children: [column.primaryKey && _jsx(IconKey, { size: 12 }), _jsx(Text, { size: "xs", fw: 700, ff: "monospace", children: column.name }), _jsx(Tooltip, { label: column.references
                                                ? `Посилання на ${column.references}`
                                                : column.nullable
                                                    ? 'Може бути порожнім'
                                                    : 'Обов’язкове', children: _jsxs(Badge, { size: "xs", variant: "light", color: column.references ? "brand" : "gray", tt: "none", styles: { label: { overflow: "visible" } }, children: [column.type, column.references ? ` → ${column.references}` : ''] }) })] }) }, column.name))), keyed && _jsx(Table.Th, {})] }) }), _jsx(Table.Tbody, { children: data.rows.map((row) => (_jsxs(Table.Tr, { children: [data.columns.map((column) => (_jsx(Table.Td, { style: { maxWidth: 280 }, children: _jsx(Cell, { column: column, value: row[column.name], editable: keyed && column.editable, onSave: (value) => save.run({ row, column, value }), onOpen: column.references ? (value) => onOpen(column.references, value) : undefined }) }, column.name))), keyed && (_jsx(Table.Td, { w: 40, children: _jsx(ActionIcon, { variant: "subtle", color: "red", "aria-label": "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0440\u044F\u0434\u043E\u043A", onClick: async () => {
                                        const confirmed = await confirmAction({
                                            title: 'Видалити рядок?',
                                            message: `Рядок ${data.primaryKey.map((name) => `${name} = ${row[name]}`).join(', ')} таблиці ${data.table} буде видалено без можливості відновлення.`,
                                            confirmLabel: 'Видалити',
                                            danger: true,
                                        });
                                        if (confirmed)
                                            await remove.run(row).catch(() => undefined);
                                    }, children: _jsx(IconTrash, { size: 16 }) }) }))] }, data.primaryKey.map((name) => row[name]).join('\u0000') || JSON.stringify(row)))) })] }) }));
}
function Cell({ column, value, editable, onSave, onOpen, }) {
    const display = value === null ? (_jsx(Text, { span: true, size: "xs", c: "dimmed", fs: "italic", children: "NULL" })) : (_jsx(Text, { span: true, size: "xs", ff: "monospace", lineClamp: 2, style: { wordBreak: 'break-all' }, children: value }));
    const link = onOpen && value !== null ? (_jsx(Tooltip, { label: `Відкрити в ${column.references}`, children: _jsx(ActionIcon, { size: "xs", variant: "subtle", onClick: () => onOpen(value), "aria-label": "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043F\u043E\u0432'\u044F\u0437\u0430\u043D\u0438\u0439 \u0440\u044F\u0434\u043E\u043A", children: _jsx(IconArrowRight, { size: 12 }) }) })) : null;
    if (!editable) {
        return (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [display, link] }));
    }
    if (column.type === 'bool') {
        return (_jsx(EditableValue, { value: value === 'true', display: display, editor: { type: 'boolean' }, onSave: async (next) => {
                await onSave(next ? 'true' : 'false');
            } }));
    }
    const long = ['text', 'json', 'jsonb'].includes(column.type);
    return (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(EditableValue, { value: value ?? '', display: display, editor: long ? { type: 'textarea' } : { type: 'text', placeholder: column.nullable ? 'порожньо = NULL' : undefined }, onSave: async (next) => {
                    await onSave(String(next ?? ''));
                } }), link] }));
}
/** A new row: only the filled cells are sent, the database fills the rest with its defaults. */
function AddRow({ data, onClose }) {
    const columns = useMemo(() => data.columns.filter((column) => column.editable || column.primaryKey), [data]);
    const [values, setValues] = useState({});
    const add = useAction(() => tablesApi.insert(data.table, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''))), {
        invalidate: INVALIDATE,
        success: 'Рядок додано',
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: `Новий рядок: ${data.table}`, size: "lg", children: _jsxs(Stack, { gap: "xs", children: [_jsx(Text, { size: "sm", c: "dimmed", children: "\u041F\u043E\u0440\u043E\u0436\u043D\u0456 \u043F\u043E\u043B\u044F \u0431\u0430\u0437\u0430 \u0437\u0430\u043F\u043E\u0432\u043D\u0438\u0442\u044C \u0441\u0430\u043C\u0430 (id, \u0434\u0430\u0442\u0438 \u0441\u0442\u0432\u043E\u0440\u0435\u043D\u043D\u044F \u0442\u043E\u0449\u043E), \u044F\u043A\u0449\u043E \u0434\u043B\u044F \u043D\u0438\u0445 \u0454 \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F \u0437\u0430 \u0437\u0430\u043C\u043E\u0432\u0447\u0443\u0432\u0430\u043D\u043D\u044F\u043C." }), columns.map((column) => (_jsx(TextInput, { label: _jsx(Text, { span: true, size: "sm", ff: "monospace", children: column.name }), description: `${column.type}${column.references ? ` → ${column.references}` : ''}${column.nullable ? '' : ', обов’язкове'}`, value: values[column.name] ?? '', onChange: (event) => {
                        const value = event.currentTarget.value;
                        setValues((current) => ({ ...current, [column.name]: value }));
                    } }, column.name))), _jsxs(Group, { justify: "flex-end", mt: "xs", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { loading: add.pending, onClick: async () => {
                                try {
                                    await add.run(undefined);
                                    onClose();
                                }
                                catch {
                                    /* already reported */
                                }
                            }, children: "\u0414\u043E\u0434\u0430\u0442\u0438" })] })] }) }));
}
