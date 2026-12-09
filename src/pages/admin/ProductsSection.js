import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Divider, Group, Modal, MultiSelect, Select, SimpleGrid, Stack, Switch, Text, Textarea, TextInput, } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconPlus } from '@tabler/icons-react';
import { boardTypesApi, firmwareApi, keys, operationsApi, productsApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { FileUrlInput } from '../../components/FileUrlInput';
import { useAction, useDelete } from '../../lib/mutations';
function toSave(product) {
    return {
        name: product.name,
        description: product.description,
        firmwareId: product.firmwareId,
        caseViewUrl: product.caseViewUrl,
        caseTemplateUrl: product.caseTemplateUrl,
        passportIncluded: Boolean(product.passportIncluded),
        passportFileUrl: product.passportFileUrl,
        instructionIncluded: Boolean(product.instructionIncluded),
        instructionFileUrl: product.instructionFileUrl,
        operationIds: product.operations.map((op) => op.id),
        c0FirmwareId: product.c0FirmwareId,
        g0FirmwareId: product.g0FirmwareId,
        boardTypeId: product.boardTypeId,
    };
}
/** Firmware options; with mcu, only firmware for that microcontroller (or with none set). */
function firmwareOptions(firmware, mcu) {
    return (firmware ?? [])
        .filter((item) => !mcu || !item.mcuType || item.mcuType === mcu)
        .map((item) => ({ value: String(item.id), label: item.name }));
}
const idOrNull = (value) => (value === null || value === undefined || value === '' ? null : Number(value));
/** Choices for the product fields, shared by the table cells and the form. */
function useProductOptions() {
    const firmware = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
    const operations = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
    const boardTypes = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
    const boardTypeOptions = useMemo(() => (boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name })), [boardTypes.data]);
    const allFirmware = useMemo(() => firmwareOptions(firmware.data), [firmware.data]);
    const c0Firmware = useMemo(() => firmwareOptions(firmware.data, 'C011'), [firmware.data]);
    const g0Firmware = useMemo(() => firmwareOptions(firmware.data, 'G030'), [firmware.data]);
    const operationOptions = useMemo(() => (operations.data ?? [])
        .filter((op) => op.active !== false)
        .map((op) => ({ value: String(op.id), label: `${op.number ?? ''} ${op.name}`.trim() })), [operations.data]);
    return { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions };
}
export function ProductsSection() {
    const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
    const { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions } = useProductOptions();
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => productsApi.update(id, dto), { invalidate: [keys.products], success: 'Збережено' });
    const remove = useDelete(productsApi.remove, { invalidate: [keys.products], what: 'продукт' });
    const columns = [
        { key: 'name', label: 'Назва', editor: { type: 'text' } },
        {
            key: 'boardTypeId',
            label: 'Тип плати',
            value: (p) => (p.boardTypeId ? String(p.boardTypeId) : null),
            render: (p) => p.boardTypeName || _jsx(Text, { c: "dimmed", span: true, children: "\u2014" }),
            editor: { type: 'select', options: boardTypeOptions, clearable: true },
        },
        {
            key: 'firmwareId',
            label: 'Прошивка',
            value: (p) => (p.firmwareId ? String(p.firmwareId) : null),
            render: (p) => p.firmwareName || _jsx(Text, { c: "dimmed", span: true, children: "\u2014" }),
            editor: { type: 'select', options: allFirmware, clearable: true },
        },
        {
            key: 'c0FirmwareId',
            label: 'Прошивка C0',
            value: (p) => (p.c0FirmwareId ? String(p.c0FirmwareId) : null),
            render: (p) => p.c0FirmwareName || _jsx(Text, { c: "dimmed", span: true, children: "\u2014" }),
            editor: { type: 'select', options: c0Firmware, clearable: true },
            hideOnMobile: true,
        },
        {
            key: 'g0FirmwareId',
            label: 'Прошивка G0',
            value: (p) => (p.g0FirmwareId ? String(p.g0FirmwareId) : null),
            render: (p) => p.g0FirmwareName || _jsx(Text, { c: "dimmed", span: true, children: "\u2014" }),
            editor: { type: 'select', options: g0Firmware, clearable: true },
            hideOnMobile: true,
        },
        {
            key: 'operationIds',
            label: 'Операції',
            sortable: false,
            value: (p) => p.operations.map((op) => String(op.id)),
            render: (p) => p.operations.length ? (_jsx(Group, { gap: 4, children: p.operations.map((op) => (_jsx(Badge, { variant: "default", tt: "none", size: "sm", children: op.name }, op.id))) })) : (_jsx(Text, { c: "dimmed", span: true, children: "\u2014" })),
            editor: { type: 'multiselect', options: operationOptions },
        },
        { key: 'passportIncluded', label: 'Паспорт', editor: { type: 'boolean' } },
        { key: 'instructionIncluded', label: 'Інструкція', editor: { type: 'boolean' } },
        {
            key: 'description',
            label: 'Опис',
            editor: { type: 'textarea' },
            render: (p) => (_jsx(Text, { size: "sm", lineClamp: 2, maw: 320, children: p.description || '—' })),
            hideOnMobile: true,
        },
    ];
    const saveCell = (product, key, value) => {
        const dto = toSave(product);
        if (key === 'operationIds')
            dto.operationIds = value.map(Number);
        else if (key === 'firmwareId' || key === 'c0FirmwareId' || key === 'g0FirmwareId' || key === 'boardTypeId') {
            dto[key] = idOrNull(value);
        }
        else
            dto[key] = value;
        return update.run({ id: product.id, dto }).then(() => undefined);
    };
    return (_jsxs(_Fragment, { children: [_jsx(DataTable, { rows: products.data, loading: products.isLoading, error: products.error, columns: columns, rowKey: (p) => p.id, initialSort: { key: 'name', direction: 'asc' }, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0443", onCellSave: saveCell, rowActions: (p) => (_jsx(RowActions, { onEdit: () => setEditing(p), onDelete: () => remove(p.id, p.name) })), toolbar: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0440\u043E\u0434\u0443\u043A\u0442" }) }), editing && (_jsx(ProductForm, { product: editing === 'new' ? null : editing, onClose: () => setEditing(null) }))] }));
}
export function ProductForm({ product, onClose }) {
    const { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions } = useProductOptions();
    const isPhone = useMediaQuery('(max-width: 36em)');
    const save = useAction((dto) => (product ? productsApi.update(product.id, dto) : productsApi.create(dto)), { invalidate: [keys.products], success: 'Продукт збережено' });
    const form = useForm({
        initialValues: {
            name: product?.name ?? '',
            description: product?.description ?? '',
            firmwareId: product?.firmwareId ? String(product.firmwareId) : null,
            c0FirmwareId: product?.c0FirmwareId ? String(product.c0FirmwareId) : null,
            g0FirmwareId: product?.g0FirmwareId ? String(product.g0FirmwareId) : null,
            operationIds: product?.operations.map((op) => String(op.id)) ?? [],
            boardTypeId: product?.boardTypeId ? String(product.boardTypeId) : null,
            passportIncluded: Boolean(product?.passportIncluded),
            passportFileUrl: product?.passportFileUrl ?? null,
            instructionIncluded: Boolean(product?.instructionIncluded),
            instructionFileUrl: product?.instructionFileUrl ?? null,
            caseViewUrl: product?.caseViewUrl ?? null,
            caseTemplateUrl: product?.caseTemplateUrl ?? null,
        },
        validate: { name: (value) => (value.trim() ? null : 'Вкажіть назву') },
    });
    const submit = form.onSubmit(async (values) => {
        try {
            await save.run({
                ...values,
                description: values.description || null,
                firmwareId: idOrNull(values.firmwareId),
                c0FirmwareId: idOrNull(values.c0FirmwareId),
                g0FirmwareId: idOrNull(values.g0FirmwareId),
                operationIds: values.operationIds.map(Number),
                boardTypeId: idOrNull(values.boardTypeId),
            });
            onClose();
        }
        catch {
            /* shown */
        }
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: product ? 'Редагування продукту' : 'Новий продукт', size: "xl", fullScreen: isPhone, children: _jsx("form", { onSubmit: submit, children: _jsxs(Stack, { children: [_jsx(TextInput, { label: "\u041D\u0430\u0437\u0432\u0430", withAsterisk: true, ...form.getInputProps('name') }), _jsx(Textarea, { label: "\u041E\u043F\u0438\u0441", autosize: true, minRows: 2, maxRows: 8, ...form.getInputProps('description') }), _jsx(Select, { label: "\u0422\u0438\u043F \u043F\u043B\u0430\u0442\u0438", description: "\u0412\u0456\u0434 \u0442\u0438\u043F\u0443 \u0437\u0430\u043B\u0435\u0436\u0430\u0442\u044C \u043D\u043E\u0440\u043C\u0438 \u0447\u0430\u0441\u0443 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0439. \u041F\u043E\u0440\u043E\u0436\u043D\u044C\u043E \u2014 \u0431\u0435\u0440\u0435\u0442\u044C\u0441\u044F \u0437 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438.", data: boardTypeOptions, clearable: true, ...form.getInputProps('boardTypeId') }), _jsx(Divider, { label: "\u041F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", labelPosition: "left" }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 3 }, children: [_jsx(Select, { label: "\u041E\u0441\u043D\u043E\u0432\u043D\u0430", data: allFirmware, clearable: true, searchable: true, ...form.getInputProps('firmwareId') }), _jsx(Select, { label: "\u0414\u043B\u044F C0 (C011)", data: c0Firmware, clearable: true, searchable: true, ...form.getInputProps('c0FirmwareId') }), _jsx(Select, { label: "\u0414\u043B\u044F G0 (G030)", data: g0Firmware, clearable: true, searchable: true, ...form.getInputProps('g0FirmwareId') })] }), _jsx(MultiSelect, { label: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u0457", description: "\u0429\u043E \u0440\u043E\u0431\u0438\u0442\u044C\u0441\u044F \u0437 \u0446\u0438\u043C \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u043C", data: operationOptions, searchable: true, ...form.getInputProps('operationIds') }), _jsx(Divider, { label: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0438 \u0442\u0430 \u043A\u043E\u0440\u043F\u0443\u0441", labelPosition: "left" }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsxs(Stack, { gap: "xs", children: [_jsx(Switch, { label: "\u0404 \u043F\u0430\u0441\u043F\u043E\u0440\u0442", ...form.getInputProps('passportIncluded', { type: 'checkbox' }) }), _jsx(FileUrlInput, { label: "\u0424\u0430\u0439\u043B \u043F\u0430\u0441\u043F\u043E\u0440\u0442\u0430", value: form.values.passportFileUrl, onChange: (url) => form.setFieldValue('passportFileUrl', url), upload: productsApi.uploadFile })] }), _jsxs(Stack, { gap: "xs", children: [_jsx(Switch, { label: "\u0404 \u0456\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0456\u044F", ...form.getInputProps('instructionIncluded', { type: 'checkbox' }) }), _jsx(FileUrlInput, { label: "\u0424\u0430\u0439\u043B \u0456\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0456\u0457", value: form.values.instructionFileUrl, onChange: (url) => form.setFieldValue('instructionFileUrl', url), upload: productsApi.uploadFile })] }), _jsx(FileUrlInput, { label: "\u0412\u0438\u0433\u043B\u044F\u0434 \u043A\u043E\u0440\u043F\u0443\u0441\u0443", value: form.values.caseViewUrl, onChange: (url) => form.setFieldValue('caseViewUrl', url), upload: productsApi.uploadFile, accept: "image/*,.pdf" }), _jsx(FileUrlInput, { label: "\u0428\u0430\u0431\u043B\u043E\u043D \u043A\u043E\u0440\u043F\u0443\u0441\u0443", value: form.values.caseTemplateUrl, onChange: (url) => form.setFieldValue('caseTemplateUrl', url), upload: productsApi.uploadFile })] }), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
