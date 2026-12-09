import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Anchor, Badge, Text } from '@mantine/core';
import { Link } from 'react-router';
import { formatDateTime } from '../../../lib/format';
import { MCU_OPTIONS, mcuType } from '../../../lib/labels';
import { RecordsSection } from './RecordsSection';
import { useFlasherOptions } from './useFlasherOptions';
/** C011 or G030; the text the station wrote, when it is something else, stays visible on hover. */
const mcu = (value) => {
    const type = mcuType(value);
    if (!type)
        return dimmed(value || null);
    return (_jsx(Badge, { variant: "light", color: type === 'C011' ? 'grape' : 'gray', tt: "none", title: value ?? undefined, children: type }));
};
const mono = (value) => value === null || value === undefined || value === '' ? (_jsx(Text, { span: true, c: "dimmed", size: "sm", children: "\u2014" })) : (_jsx(Text, { span: true, size: "sm", ff: "monospace", children: value }));
const dimmed = (value) => value ? (value) : (_jsx(Text, { span: true, c: "dimmed", size: "sm", children: "\u2014" }));
function createdAt() {
    return {
        key: 'createdAt',
        label: 'Час',
        render: (row) => formatDateTime(row.createdAt),
        editor: { type: 'datetime' },
        searchable: false,
    };
}
function worker(options) {
    return {
        key: 'flasherId',
        label: 'Хто',
        value: (row) => (row.flasherId == null ? null : String(row.flasherId)),
        render: (row) => dimmed(row.worker ?? (row.flasherId != null ? `№${row.flasherId}` : null)),
        editor: { type: 'select', options },
    };
}
export function RegistrationsSection() {
    const workers = useFlasherOptions();
    const columns = [
        createdAt(),
        {
            key: 'serialNumber',
            label: 'Серійний номер',
            render: (row) => mono(row.serialNumber),
            editor: { type: 'text' },
        },
        { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
        { key: 'mcuName', label: 'MCU', value: (row) => mcuType(row.mcuName), render: (row) => mcu(row.mcuName), editor: { type: 'select', options: MCU_OPTIONS }, hideOnMobile: true },
        { key: 'mcuId', label: 'MCU ID', render: (row) => mono(row.mcuId), editor: { type: 'text' }, hideOnMobile: true, hidden: true },
        {
            key: 'registrationType',
            label: 'Тип',
            render: (row) => (row.registrationType === 'REWORK' ? 'Переробка' : 'Нова'),
            editor: {
                type: 'select',
                options: [
                    { value: 'PRODUCTION', label: 'Нова' },
                    { value: 'REWORK', label: 'Переробка' },
                ],
            },
            hideOnMobile: true,
        },
        { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' } },
        worker(workers),
        {
            key: 'orderRequestId',
            label: 'Замовлення',
            render: (row) => row.orderRequestId ? (_jsxs(Anchor, { component: Link, to: `/orders?open=${row.orderRequestId}`, size: "sm", children: ["\u2116", row.orderRequestId, row.trackingNumberIn && (_jsxs(Text, { span: true, c: "dimmed", size: "xs", children: [' ', "\u00B7 \u0422\u0422\u041D ", row.trackingNumberIn] }))] })) : (dimmed(null)),
            value: (row) => row.orderRequestId,
            hideOnMobile: true,
        },
    ];
    return (_jsx(RecordsSection, { kind: "registrations", what: "\u0437\u0430\u043F\u0438\u0441 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", columns: columns, label: (row) => row.serialNumber, searchPlaceholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440, \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430, \u0441\u0442\u0430\u043D\u0446\u0456\u044F" }));
}
export function BoxReportsSection() {
    const workers = useFlasherOptions();
    const columns = [
        createdAt(),
        {
            key: 'boxNumber',
            label: 'Коробка',
            render: (row) => (_jsxs(Anchor, { component: Link, to: `/box/${row.boxNumber}`, size: "sm", fw: 600, children: ["\u2116", row.boxNumber] })),
            editor: { type: 'number', min: 1 },
        },
        { key: 'quantity', label: 'Плат', editor: { type: 'number', min: 1 }, align: 'right' },
        {
            key: 'serialNumbersText',
            label: 'Діапазон',
            render: (row) => (_jsx(Text, { size: "sm", ff: "monospace", lineClamp: 2, maw: 320, c: row.serialNumbersText ? undefined : 'dimmed', children: row.serialNumbersText || '—' })),
            // Ranges and single numbers: "D0000001-D0000050, D0000099"; the count follows.
            editor: { type: 'textarea' },
        },
        { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
        {
            key: 'datePlanId',
            label: 'Завдання',
            render: (row) => (row.datePlanId ? `№${row.datePlanId}` : dimmed(null)),
            value: (row) => row.datePlanId,
            editor: { type: 'number', min: 1 },
            hideOnMobile: true,
        },
        worker(workers),
    ];
    return (_jsx(RecordsSection, { kind: "box-reports", what: "\u043A\u043E\u0440\u043E\u0431\u043A\u0443", columns: columns, label: (row) => `Коробка №${row.boxNumber}`, searchPlaceholder: "\u041D\u043E\u043C\u0435\u0440 \u043A\u043E\u0440\u043E\u0431\u043A\u0438, \u0441\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440, \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430, \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F" }));
}
export function ReplacementsSection() {
    const workers = useFlasherOptions();
    const columns = [
        createdAt(),
        { key: 'oldSerial', label: 'Стара плата', render: (row) => mono(row.oldSerial), editor: { type: 'text' } },
        { key: 'newSerial', label: 'Нова плата', render: (row) => mono(row.newSerial), editor: { type: 'text' } },
        { key: 'oldMcuId', label: 'MCU було', render: (row) => mono(row.oldMcuId), editor: { type: 'text' }, hideOnMobile: true },
        { key: 'newMcuId', label: 'MCU стало', render: (row) => mono(row.newMcuId), editor: { type: 'text' }, hideOnMobile: true },
        { key: 'boxNumber', label: 'Коробка', editor: { type: 'number', min: 1 } },
        { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' }, hideOnMobile: true },
        worker(workers),
    ];
    return (_jsx(RecordsSection, { kind: "replacements", what: "\u0437\u0430\u043C\u0456\u043D\u0443", columns: columns, label: (row) => `${row.oldSerial} → ${row.newSerial}`, searchPlaceholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440, \u0441\u0442\u0430\u043D\u0446\u0456\u044F" }));
}
export function ReworksSection() {
    const workers = useFlasherOptions();
    const columns = [
        createdAt(),
        { key: 'serialNumber', label: 'Серійний номер', render: (row) => mono(row.serialNumber), editor: { type: 'text' } },
        { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
        { key: 'mcuName', label: 'MCU', value: (row) => mcuType(row.mcuName), render: (row) => mcu(row.mcuName), editor: { type: 'select', options: MCU_OPTIONS }, hideOnMobile: true },
        { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' } },
        worker(workers),
        {
            key: 'trackingNumberIn',
            label: 'Замовлення',
            render: (row) => (row.trackingNumberIn ? mono(`№${row.trackingNumberIn}`) : dimmed(null)),
            hideOnMobile: true,
        },
    ];
    return (_jsx(RecordsSection, { kind: "reworks", what: "\u0437\u0430\u043F\u0438\u0441 \u043F\u0435\u0440\u0435\u0440\u043E\u0431\u043A\u0438", columns: columns, label: (row) => row.serialNumber, searchPlaceholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440, \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430, \u0441\u0442\u0430\u043D\u0446\u0456\u044F" }));
}
