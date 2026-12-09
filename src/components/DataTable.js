import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ActionIcon, Alert, Box, Card, Center, Checkbox, Menu, Tooltip, Group, Pagination, ScrollArea, Select, Skeleton, Stack, Table, Text, TextInput, UnstyledButton, } from '@mantine/core';
import { useDebouncedValue, useLocalStorage, useMediaQuery } from '@mantine/hooks';
import { IconAlertTriangle, IconChevronDown, IconChevronUp, IconColumns3, IconDatabaseOff, IconSearch, IconSelector, } from '@tabler/icons-react';
import { EditableValue } from './EditableValue';
import { matchesSearch } from '../lib/format';
import classes from './DataTable.module.css';
const PAGE_SIZES = ['10', '25', '50', '100'];
/** A column's value in a row: its own getter, else the row field of the same name. */
function valueOf(column, row) {
    return column.value ? column.value(row) : row[column.key];
}
export function DataTable({ rows, columns, rowKey, loading, error, onCellSave, rowActions, cardTitle, onRowClick, toolbar, searchPlaceholder = 'Пошук…', emptyText = 'Записів немає', pageSize: initialPageSize = 25, initialSort, rowStyle, tableId, }) {
    // Which optional columns are on: kept per table in the browser.
    const [shown, setShown] = useLocalStorage({
        key: `fcat-columns:${tableId ?? 'none'}`,
        defaultValue: {},
    });
    const isShown = (column) => shown[column.key] ?? !column.hidden;
    const isMobile = useMediaQuery('(max-width: 48em)');
    const [search, setSearch] = useState('');
    const [debouncedSearch] = useDebouncedValue(search, 200);
    const [sort, setSort] = useState(initialSort ?? null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(initialPageSize);
    const filtered = useMemo(() => {
        const list = rows ?? [];
        const searchable = columns.filter((column) => column.searchable !== false);
        const found = debouncedSearch
            ? list.filter((row) => matchesSearch(debouncedSearch, ...searchable.map((column) => valueOf(column, row))))
            : list;
        if (!sort)
            return found;
        const column = columns.find((item) => item.key === sort.key);
        if (!column)
            return found;
        const factor = sort.direction === 'asc' ? 1 : -1;
        return [...found].sort((a, b) => factor * compare(valueOf(column, a), valueOf(column, b)));
    }, [rows, columns, debouncedSearch, sort]);
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(page, pages);
    const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const toggleSort = (key) => {
        setPage(1);
        setSort((current) => current?.key !== key
            ? { key, direction: 'asc' }
            : current.direction === 'asc'
                ? { key, direction: 'desc' }
                : null);
    };
    const cell = (column, row) => {
        const raw = valueOf(column, row);
        const display = column.render ? column.render(row) : formatRaw(raw);
        const editor = typeof column.editor === 'function' ? column.editor(row) : column.editor;
        if (!editor || !onCellSave)
            return display;
        return (_jsx(EditableValue, { value: raw, display: display, editor: editor, onSave: (value) => onCellSave(row, column.key, value) }));
    };
    const header = (_jsxs(Group, { justify: "space-between", gap: "sm", mb: "sm", wrap: "wrap", children: [_jsx(TextInput, { leftSection: _jsx(IconSearch, { size: 16 }), placeholder: searchPlaceholder, value: search, onChange: (event) => {
                    setSearch(event.currentTarget.value);
                    setPage(1);
                }, className: classes.search }), (toolbar || (tableId && !isMobile)) && (_jsxs(Group, { gap: "sm", wrap: "wrap", children: [toolbar, tableId && !isMobile && (_jsxs(Menu, { closeOnItemClick: false, position: "bottom-end", shadow: "md", children: [_jsx(Menu.Target, { children: _jsx(Tooltip, { label: "\u041A\u043E\u043B\u043E\u043D\u043A\u0438", children: _jsx(ActionIcon, { variant: "default", size: "lg", "aria-label": "\u041A\u043E\u043B\u043E\u043D\u043A\u0438", children: _jsx(IconColumns3, { size: 18 }) }) }) }), _jsxs(Menu.Dropdown, { mah: "70vh", style: { overflowY: 'auto' }, children: [_jsx(Menu.Label, { children: "\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u043A\u043E\u043B\u043E\u043D\u043A\u0438" }), columns
                                        .filter((column) => !column.hideOnDesktop)
                                        .map((column) => (_jsx(Menu.Item, { leftSection: _jsx(Checkbox, { size: "xs", readOnly: true, checked: isShown(column), tabIndex: -1 }), onClick: () => setShown((current) => ({ ...current, [column.key]: !isShown(column) })), children: column.label }, column.key))), _jsx(Menu.Divider, {}), _jsx(Menu.Item, { onClick: () => setShown(Object.fromEntries(columns.filter((column) => !column.hideOnDesktop).map((column) => [column.key, true]))), children: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0432\u0441\u0456" }), _jsx(Menu.Item, { onClick: () => setShown({}), children: "\u042F\u043A \u0431\u0443\u043B\u043E \u0441\u043F\u043E\u0447\u0430\u0442\u043A\u0443" })] })] }))] }))] }));
    if (error) {
        return (_jsxs(Box, { children: [header, _jsx(Alert, { color: "red", icon: _jsx(IconAlertTriangle, {}), title: "\u041D\u0435 \u0432\u0434\u0430\u043B\u043E\u0441\u044F \u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 \u0434\u0430\u043D\u0456", children: error instanceof Error ? error.message : String(error) })] }));
    }
    const footer = filtered.length > 0 && (_jsxs(Group, { justify: "space-between", mt: "md", gap: "sm", children: [_jsxs(Group, { gap: "xs", children: [_jsx(Text, { size: "sm", c: "dimmed", children: filtered.length === (rows?.length ?? 0)
                            ? `Усього: ${filtered.length}`
                            : `Знайдено: ${filtered.length} з ${rows?.length ?? 0}` }), !isMobile && (_jsx(Select, { size: "xs", w: 80, data: PAGE_SIZES, value: String(pageSize), allowDeselect: false, onChange: (value) => {
                            setPageSize(Number(value));
                            setPage(1);
                        }, "aria-label": "\u0420\u044F\u0434\u043A\u0456\u0432 \u043D\u0430 \u0441\u0442\u043E\u0440\u0456\u043D\u0446\u0456" }))] }), pages > 1 && (_jsx(Pagination, { size: isMobile ? 'sm' : 'md', value: currentPage, onChange: setPage, total: pages, siblings: isMobile ? 0 : 1 }))] }));
    const empty = (_jsx(Center, { py: "xl", children: _jsxs(Stack, { align: "center", gap: 6, children: [_jsx(IconDatabaseOff, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), _jsx(Text, { c: "dimmed", size: "sm", children: debouncedSearch ? 'Нічого не знайдено' : emptyText })] }) }));
    if (isMobile) {
        const cardColumns = columns.filter((column) => !column.hideOnMobile);
        // With a custom title every column goes into the card body; otherwise the first is the title.
        const [titleColumn, ...rest] = cardColumns;
        const detailColumns = cardTitle ? cardColumns : rest;
        return (_jsxs(Box, { children: [header, loading && !rows ? (_jsx(Stack, { gap: "sm", children: Array.from({ length: 4 }, (_, index) => (_jsx(Skeleton, { height: 110, radius: "md" }, index))) })) : visible.length === 0 ? (empty) : (_jsx(Stack, { gap: "sm", children: visible.map((row) => (_jsxs(Card, { withBorder: true, radius: "md", padding: "sm", className: onRowClick ? classes.clickable : undefined, onClick: onRowClick ? () => onRowClick(row) : undefined, style: rowStyle?.(row), children: [_jsx(Text, { fw: 600, mb: 6, component: "div", children: cardTitle ? cardTitle(row) : titleColumn && cell(titleColumn, row) }), _jsx(Stack, { gap: 4, children: detailColumns.map((column) => (_jsxs(Group, { gap: "xs", wrap: "nowrap", align: "flex-start", children: [_jsx(Text, { size: "xs", c: "dimmed", w: 110, style: { flex: 'none' }, pt: 3, children: column.label }), _jsx(Box, { size: "sm", style: { flex: 1, minWidth: 0 }, component: "div", fz: "sm", children: cell(column, row) })] }, column.key))) }), rowActions && (_jsx(Group, { justify: "flex-end", gap: "xs", mt: "sm", pt: "xs", className: classes.cardActions, onClick: (event) => event.stopPropagation(), children: rowActions(row) }))] }, rowKey(row)))) })), footer] }));
    }
    const tableColumns = columns.filter((column) => !column.hideOnDesktop && (!tableId || isShown(column)));
    return (_jsxs(Box, { children: [header, _jsxs(ScrollArea, { type: "auto", scrollbars: "x", offsetScrollbars: "x", className: classes.scroll, children: [_jsxs(Table, { highlightOnHover: true, verticalSpacing: "xs", className: classes.table, children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [tableColumns.map((column) => {
                                            const sortable = column.sortable !== false;
                                            const active = sort?.key === column.key;
                                            return (_jsx(Table.Th, { ta: column.align, children: sortable ? (_jsxs(UnstyledButton, { onClick: () => toggleSort(column.key), className: classes.sortButton, children: [_jsx("span", { children: column.label }), active ? (sort?.direction === 'asc' ? (_jsx(IconChevronUp, { size: 14 })) : (_jsx(IconChevronDown, { size: 14 }))) : (_jsx(IconSelector, { size: 14, className: classes.sortIdle }))] })) : (column.label) }, column.key));
                                        }), _jsx(Table.Th, { className: classes.filler, "aria-hidden": true }), rowActions && _jsx(Table.Th, { className: classes.actions })] }) }), _jsx(Table.Tbody, { children: loading && !rows
                                    ? Array.from({ length: 6 }, (_, index) => (_jsxs(Table.Tr, { children: [tableColumns.map((column) => (_jsx(Table.Td, { children: _jsx(Skeleton, { height: 14, width: 90, radius: "sm" }) }, column.key))), _jsx(Table.Td, { className: classes.filler, "aria-hidden": true }), rowActions && _jsx(Table.Td, {})] }, index)))
                                    : visible.map((row) => (_jsxs(Table.Tr, { className: onRowClick ? classes.clickable : undefined, onClick: onRowClick ? () => onRowClick(row) : undefined, style: rowStyle?.(row), children: [tableColumns.map((column) => (_jsx(Table.Td, { ta: column.align, children: _jsx("div", { className: classes.content, "data-align": column.align, children: cell(column, row) }) }, column.key))), _jsx(Table.Td, { className: classes.filler, "aria-hidden": true }), rowActions && (_jsx(Table.Td, { className: classes.actions, onClick: (event) => event.stopPropagation(), children: _jsx(Group, { gap: 4, wrap: "nowrap", justify: "flex-end", children: rowActions(row) }) }))] }, rowKey(row)))) })] }), !loading && visible.length === 0 && empty] }), footer] }));
}
function compare(a, b) {
    const empty = (value) => value === null || value === undefined || value === '';
    if (empty(a) && empty(b))
        return 0;
    if (empty(a))
        return 1;
    if (empty(b))
        return -1;
    if (typeof a === 'number' && typeof b === 'number')
        return a - b;
    if (typeof a === 'boolean' && typeof b === 'boolean')
        return Number(a) - Number(b);
    return String(a).localeCompare(String(b), 'uk', { numeric: true, sensitivity: 'base' });
}
function formatRaw(value) {
    if (value === null || value === undefined || value === '')
        return _jsx(Text, { c: "dimmed", span: true, children: "\u2014" });
    if (typeof value === 'boolean')
        return value ? 'Так' : 'Ні';
    if (Array.isArray(value))
        return value.join(', ');
    return String(value);
}
