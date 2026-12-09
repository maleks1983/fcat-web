import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Divider, Group, Modal, NumberInput, Select, SimpleGrid, Stack, Text, } from '@mantine/core';
import { DateInput, DateTimePicker } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { keys, operationsApi, shiftsApi, usersApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDate, formatDuration, formatTime, personName, toIsoDate, toIsoDateTime, } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';
function toSave(shift) {
    return {
        userId: shift.userId,
        workDate: shift.workDate,
        startedAt: shift.startedAt,
        finishedAt: shift.finishedAt,
        operations: (shift.operations ?? [])
            .filter((op) => op.operationId !== null)
            .map((op) => ({ operationId: op.operationId, quantity: op.quantity ?? 0 })),
    };
}
export function ShiftsSection() {
    const shifts = useQuery({ queryKey: keys.shifts('all'), queryFn: shiftsApi.list });
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => shiftsApi.update(id, dto), { invalidate: [['shifts']], success: 'Збережено' });
    const remove = useDelete(shiftsApi.remove, { invalidate: [['shifts']], what: 'робочу зміну' });
    const columns = [
        { key: 'userName', label: 'Працівник' },
        {
            key: 'workDate',
            label: 'Дата',
            editor: { type: 'date' },
            render: (s) => formatDate(s.workDate),
        },
        {
            key: 'time',
            label: 'Час',
            value: (s) => s.startedAt,
            render: (s) => `${formatTime(s.startedAt)} – ${s.finishedAt ? formatTime(s.finishedAt) : '…'}`,
            searchable: false,
        },
        {
            key: 'actualSeconds',
            label: 'Фактично',
            render: (s) => (s.actualSeconds ? formatDuration(s.actualSeconds) : '—'),
            align: 'right',
        },
        {
            key: 'standardSeconds',
            label: 'Норматив',
            render: (s) => (s.standardSeconds ? formatDuration(s.standardSeconds) : '—'),
            align: 'right',
            hideOnMobile: true,
        },
        {
            key: 'status',
            label: 'Стан',
            render: (s) => s.status === 'IN_PROGRESS' ? (_jsx(Badge, { color: "teal", tt: "none", children: "\u0422\u0440\u0438\u0432\u0430\u0454" })) : (_jsx(Badge, { color: "green", variant: "light", tt: "none", children: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E" })),
        },
        {
            key: 'operations',
            label: 'Операції',
            sortable: false,
            value: (s) => (s.operations ?? []).map((op) => op.operationName).join(', '),
            render: (s) => s.operations?.length ? (_jsx(Text, { size: "sm", lineClamp: 2, maw: 280, children: s.operations.map((op) => `${op.operationName} × ${op.quantity}`).join(', ') })) : (_jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            hideOnMobile: true,
        },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(DataTable, { rows: shifts.data, loading: shifts.isLoading, error: shifts.error, columns: columns, rowKey: (s) => s.id, initialSort: { key: 'workDate', direction: 'desc' }, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u0437\u0430 \u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u043E\u043C", onCellSave: (s, key, value) => update.run({ id: s.id, dto: { ...toSave(s), [key]: value } }).then(() => undefined), rowActions: (s) => (_jsx(RowActions, { onEdit: () => setEditing(s), onDelete: () => remove(s.id, s.userName ?? undefined) })), toolbar: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u0437\u043C\u0456\u043D\u0443 \u0432\u0440\u0443\u0447\u043D\u0443" }) }), editing && (_jsx(ShiftForm, { shift: editing === 'new' ? null : editing, onClose: () => setEditing(null) }))] }));
}
/**
 * Create or edit a work shift. For a new shift, preset can fill in the worker and the day
 * (the shift then runs 08:00–17:00 by default).
 */
export function ShiftForm({ shift, preset, onClose, }) {
    const usersQuery = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
    const operationsQuery = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
    const users = useMemo(() => (usersQuery.data ?? [])
        // Deactivated people are not offered, unless the shift being edited is theirs.
        .filter((u) => u.active !== false || u.id === shift?.userId)
        .map((u) => ({
        value: u.id,
        label: personName(u.lastName, u.firstName) || u.phone,
    })), [usersQuery.data, shift?.userId]);
    const operations = useMemo(() => (operationsQuery.data ?? []).map((op) => ({ value: String(op.id), label: op.name })), [operationsQuery.data]);
    const presetDay = preset ? dayjs(preset.workDate) : null;
    const save = useAction((dto) => (shift ? shiftsApi.update(shift.id, dto) : shiftsApi.createManual(dto)), { invalidate: [['shifts']], success: 'Зміну збережено' });
    const form = useForm({
        initialValues: {
            userId: shift?.userId ?? preset?.userId ?? null,
            workDate: dayjs(shift?.workDate ?? preset?.workDate ?? undefined).toDate(),
            startedAt: shift?.startedAt
                ? dayjs(shift.startedAt).toDate()
                : (presetDay ?? dayjs()).hour(8).minute(0).second(0).toDate(),
            finishedAt: shift?.finishedAt
                ? dayjs(shift.finishedAt).toDate()
                : (presetDay ? presetDay.hour(17).minute(0).second(0).toDate() : null),
            operations: (shift?.operations ?? [])
                .filter((op) => op.operationId !== null)
                .map((op) => ({ operationId: String(op.operationId), quantity: op.quantity ?? 0 })),
        },
        validate: {
            userId: (value) => (value ? null : 'Оберіть працівника'),
            workDate: (value) => (value ? null : 'Вкажіть дату'),
            finishedAt: (value, values) => value && values.startedAt && dayjs(value).isBefore(values.startedAt) ? 'Кінець раніше за початок' : null,
        },
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: shift ? 'Редагування зміни' : preset ? 'Додати час роботи' : 'Нова зміна', size: "lg", children: _jsx("form", { onSubmit: form.onSubmit(async (v) => {
                try {
                    await save.run({
                        userId: v.userId,
                        workDate: toIsoDate(v.workDate),
                        startedAt: toIsoDateTime(v.startedAt),
                        finishedAt: toIsoDateTime(v.finishedAt),
                        operations: v.operations
                            .filter((op) => op.operationId)
                            .map((op) => ({ operationId: Number(op.operationId), quantity: Number(op.quantity) || 0 })),
                    });
                    onClose();
                }
                catch {
                    /* shown */
                }
            }), children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(Select, { label: "\u041F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A", withAsterisk: true, data: users, searchable: true, ...form.getInputProps('userId') }), _jsx(DateInput, { label: "\u0414\u0430\u0442\u0430", withAsterisk: true, valueFormat: "DD.MM.YYYY", ...form.getInputProps('workDate') }), _jsx(DateTimePicker, { label: "\u041F\u043E\u0447\u0430\u0442\u043E\u043A", valueFormat: "DD.MM.YYYY HH:mm", ...form.getInputProps('startedAt') }), _jsx(DateTimePicker, { label: "\u041A\u0456\u043D\u0435\u0446\u044C", valueFormat: "DD.MM.YYYY HH:mm", clearable: true, ...form.getInputProps('finishedAt') })] }), _jsx(Divider, { label: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u0456 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0457", labelPosition: "left" }), form.values.operations.length === 0 && (_jsx(Text, { size: "sm", c: "dimmed", children: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u0439 \u043D\u0435\u043C\u0430\u0454" })), form.values.operations.map((_, index) => (_jsxs(Group, { gap: "xs", wrap: "nowrap", align: "flex-end", children: [_jsx(Select, { label: index === 0 ? 'Операція' : undefined, data: operations, searchable: true, style: { flex: 1 }, ...form.getInputProps(`operations.${index}.operationId`) }), _jsx(NumberInput, { label: index === 0 ? 'Кількість' : undefined, min: 0, w: 110, ...form.getInputProps(`operations.${index}.quantity`) }), _jsx(ActionIcon, { variant: "subtle", color: "red", size: "lg", onClick: () => form.removeListItem('operations', index), "aria-label": "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044E", children: _jsx(IconTrash, { size: 16 }) })] }, index))), _jsx(Button, { variant: "light", leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => form.insertListItem('operations', { operationId: '', quantity: 1 }), w: "fit-content", children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044E" }), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
