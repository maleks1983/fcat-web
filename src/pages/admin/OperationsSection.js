import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, Modal, NumberInput, SimpleGrid, Stack, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { keys, operationsApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDuration } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';
const toSave = ({ id: _id, ...rest }) => rest;
export function OperationsSection() {
    const query = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => operationsApi.update(id, dto), { invalidate: [keys.operations, keys.products], success: 'Збережено' });
    const remove = useDelete(operationsApi.remove, {
        invalidate: [keys.operations, keys.products],
        what: 'операцію',
    });
    const columns = [
        { key: 'number', label: '№', editor: { type: 'number', min: 0 } },
        { key: 'name', label: 'Назва', editor: { type: 'text' } },
        {
            key: 'standardSeconds',
            label: 'Норматив, сек',
            editor: { type: 'number', min: 0 },
            render: (op) => (_jsxs("span", { children: [op.standardSeconds ?? '—', ' ', op.standardSeconds ? (_jsx(Badge, { variant: "default", size: "xs", tt: "none", ml: 4, children: formatDuration(op.standardSeconds) })) : null] })),
        },
        {
            key: 'coefficient',
            label: 'Коефіцієнт',
            editor: { type: 'number', min: 0, step: 0.1, decimalScale: 3 },
        },
        { key: 'active', label: 'Активна', editor: { type: 'boolean' } },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(DataTable, { rows: query.data, loading: query.isLoading, error: query.error, columns: columns, rowKey: (op) => op.id, cardTitle: (op) => `${op.number ?? ''} ${op.name}`.trim(), initialSort: { key: 'number', direction: 'asc' }, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0457", onCellSave: (op, key, value) => update.run({ id: op.id, dto: { ...toSave(op), [key]: value } }).then(() => undefined), rowStyle: (op) => (op.active === false ? { opacity: 0.55 } : undefined), rowActions: (op) => (_jsx(RowActions, { onEdit: () => setEditing(op), onDelete: () => remove(op.id, op.name) })), toolbar: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044E" }) }), editing && (_jsx(OperationForm, { operation: editing === 'new' ? null : editing, onClose: () => setEditing(null) }))] }));
}
function OperationForm({ operation, onClose }) {
    const save = useAction((dto) => operation ? operationsApi.update(operation.id, dto) : operationsApi.create(dto), { invalidate: [keys.operations, keys.products], success: 'Операцію збережено' });
    const form = useForm({
        initialValues: operation
            ? toSave(operation)
            : { number: null, name: '', standardSeconds: null, coefficient: 1, active: true },
        validate: { name: (value) => (value.trim() ? null : 'Вкажіть назву') },
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: operation ? 'Редагування операції' : 'Нова операція', children: _jsx("form", { onSubmit: form.onSubmit(async (values) => {
                try {
                    await save.run(values);
                    onClose();
                }
                catch {
                    /* shown */
                }
            }), children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, xs: 3 }, children: [_jsx(NumberInput, { label: "\u041D\u043E\u043C\u0435\u0440", min: 0, ...form.getInputProps('number') }), _jsx(TextInput, { label: "\u041D\u0430\u0437\u0432\u0430", withAsterisk: true, style: { gridColumn: 'span 2' }, ...form.getInputProps('name') })] }), _jsxs(SimpleGrid, { cols: 2, children: [_jsx(NumberInput, { label: "\u041D\u043E\u0440\u043C\u0430\u0442\u0438\u0432, \u0441\u0435\u043A", min: 0, ...form.getInputProps('standardSeconds') }), _jsx(NumberInput, { label: "\u041A\u043E\u0435\u0444\u0456\u0446\u0456\u0454\u043D\u0442", min: 0, step: 0.1, decimalScale: 3, ...form.getInputProps('coefficient') })] }), _jsx(Switch, { label: "\u0410\u043A\u0442\u0438\u0432\u043D\u0430", ...form.getInputProps('active', { type: 'checkbox' }) }), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
