import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Divider, Group, Modal, NumberInput, Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { boardTypesApi, keys, operationsApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';
import { boardFirmwareProfile, FIRMWARE_PROFILE_LABELS } from '../../lib/firmwareProfiles';
const PROFILE_OPTIONS = Object.entries(FIRMWARE_PROFILE_LABELS).map(([value, label]) => ({ value, label }));
const toSave = ({ id: _id, ...rest }) => rest;
export function BoardTypesSection() {
    const query = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => boardTypesApi.update(id, dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
    const remove = useDelete(boardTypesApi.remove, { invalidate: [keys.boardTypes, keys.firmware], what: 'тип плати' });
    const columns = [
        { key: 'name', label: 'Назва', editor: { type: 'text' } },
        { key: 'firmwareProfile', label: 'Профіль', render: (row) => FIRMWARE_PROFILE_LABELS[boardFirmwareProfile(row)] },
        { key: 'norms', label: 'Норми', searchable: false, render: (row) => row.norms.length ? row.norms.map((n) => `${n.operationName ?? n.operationId} ×${n.factor ?? 1}`).join(', ') : '—' },
        { key: 'description', label: 'Опис', editor: { type: 'textarea' }, render: (row) => row.description || '—' },
    ];
    return _jsxs(_Fragment, { children: [_jsx(DataTable, { rows: query.data, loading: query.isLoading, error: query.error, columns: columns, rowKey: (row) => row.id, onCellSave: (row, key, value) => update.run({ id: row.id, dto: { ...toSave(row), [key]: value } }).then(() => undefined), rowActions: (row) => _jsx(RowActions, { onEdit: () => setEditing(row), onDelete: () => remove(row.id, row.name) }), toolbar: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u0442\u0438\u043F \u043F\u043B\u0430\u0442\u0438" }) }), editing && _jsx(BoardTypeForm, { boardType: editing === 'new' ? null : editing, onClose: () => setEditing(null) })] });
}
const numberOrNull = (value) => (value === '' || value === null || value === undefined ? null : Number(value));
function BoardTypeForm({ boardType, onClose }) {
    const save = useAction((dto) => boardType ? boardTypesApi.update(boardType.id, dto) : boardTypesApi.create(dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
    const operations = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
    const existingNorms = Object.fromEntries((boardType?.norms ?? []).map((n) => [String(n.operationId), { coefficient: n.coefficient ?? '', standardSeconds: n.standardSeconds ?? '' }]));
    const form = useForm({
        initialValues: {
            name: boardType?.name ?? '',
            description: boardType?.description ?? '',
            firmwareProfile: boardFirmwareProfile(boardType),
            norms: existingNorms,
        },
        validate: { name: (v) => v.trim() ? null : 'Вкажіть назву' },
    });
    const shownOperations = (operations.data ?? []).filter((op) => op.active !== false || form.values.norms[String(op.id)]);
    const norm = (id) => form.values.norms[String(id)] ?? { coefficient: '', standardSeconds: '' };
    const setNorm = (id, patch) => form.setFieldValue('norms', { ...form.values.norms, [String(id)]: { ...norm(id), ...patch } });
    const submit = form.onSubmit(async (v) => {
        const norms = Object.entries(v.norms)
            .map(([operationId, n]) => ({ operationId: Number(operationId), coefficient: numberOrNull(n.coefficient), standardSeconds: numberOrNull(n.standardSeconds) }))
            .filter((n) => n.coefficient !== null || n.standardSeconds !== null);
        try {
            await save.run({ name: v.name.trim(), description: v.description.trim() || null, firmwareProfile: v.firmwareProfile, norms });
            onClose();
        }
        catch { /* useAction has already shown the error */ }
    });
    return _jsx(Modal, { opened: true, onClose: onClose, title: boardType ? 'Редагування типу плати' : 'Новий тип плати', size: "lg", children: _jsx("form", { onSubmit: submit, children: _jsxs(Stack, { children: [_jsx(TextInput, { label: "\u041D\u0430\u0437\u0432\u0430", withAsterisk: true, ...form.getInputProps('name') }), _jsx(Select, { label: "\u041F\u0440\u043E\u0444\u0456\u043B\u044C \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438 \u0456 \u0442\u0435\u0441\u0442\u0443\u0432\u0430\u043D\u043D\u044F", description: "\u0412\u0438\u0437\u043D\u0430\u0447\u0430\u0454 \u043F\u043E\u043B\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438, \u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u043D\u0430\u0437\u0432\u0438, \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0456 MCU \u0442\u0430 \u043F\u0430\u0440\u0441\u0435\u0440 \u0434\u0456\u0430\u0433\u043D\u043E\u0441\u0442\u0438\u0447\u043D\u043E\u0433\u043E \u0437\u0432\u0456\u0442\u0443.", data: PROFILE_OPTIONS, allowDeselect: false, ...form.getInputProps('firmwareProfile') }), _jsx(Textarea, { label: "\u041E\u043F\u0438\u0441", ...form.getInputProps('description') }), _jsx(Divider, { label: "\u041D\u043E\u0440\u043C\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0439", labelPosition: "left" }), _jsx(Text, { size: "xs", c: "dimmed", children: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u0457 \u0441\u043F\u0456\u043B\u044C\u043D\u0456 \u0434\u043B\u044F \u0432\u0441\u0456\u0445 \u0442\u0438\u043F\u0456\u0432. \u0422\u0443\u0442 \u0432\u043A\u0430\u0437\u0443\u0454\u0442\u044C\u0441\u044F, \u0443 \u0441\u043A\u0456\u043B\u044C\u043A\u0438 \u0440\u0430\u0437\u0456\u0432 \u0434\u043E\u0432\u0448\u0435 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044F \u0442\u0440\u0438\u0432\u0430\u0454 \u043D\u0430 \u0446\u044C\u043E\u043C\u0443 \u0442\u0438\u043F\u0456 (\u043A\u043E\u0435\u0444\u0456\u0446\u0456\u0454\u043D\u0442), \u0430\u0431\u043E \u044F\u0432\u043D\u0438\u0439 \u0447\u0430\u0441. \u041F\u043E\u0440\u043E\u0436\u043D\u044C\u043E \u2014 \u044F\u043A \u0443 \u0441\u0430\u043C\u043E\u0457 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0457 (\u043A\u043E\u0435\u0444\u0456\u0446\u0456\u0454\u043D\u0442 1)." }), shownOperations.map((op) => _jsxs(Group, { gap: "xs", wrap: "nowrap", align: "flex-end", children: [_jsxs(Text, { size: "sm", style: { flex: 1 }, children: [`${op.number ?? ''} ${op.name}`.trim(), _jsx(Text, { span: true, size: "xs", c: "dimmed", children: op.standardSeconds ? ` · ${op.standardSeconds} с` : '' })] }), _jsx(NumberInput, { w: 110, size: "xs", label: "\u041A\u043E\u0435\u0444\u0456\u0446\u0456\u0454\u043D\u0442", placeholder: "1", min: 0.01, step: 0.1, decimalScale: 2, value: norm(op.id).coefficient, onChange: (value) => setNorm(op.id, { coefficient: value }) }), _jsx(NumberInput, { w: 110, size: "xs", label: "\u0410\u0431\u043E \u0447\u0430\u0441, \u0441", placeholder: op.standardSeconds ? String(op.standardSeconds) : '', min: 0, allowDecimal: false, disabled: norm(op.id).coefficient !== '', value: norm(op.id).standardSeconds, onChange: (value) => setNorm(op.id, { standardSeconds: value }) })] }, op.id)), _jsxs(Group, { justify: "flex-end", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) });
}
