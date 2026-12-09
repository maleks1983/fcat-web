import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Group, Modal, NumberInput, Select, Stack, Text, TextInput, Tooltip } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconArrowBackUp, IconPlus, IconRefresh } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, journalApi, operationsApi } from '../../api/endpoints';
import { formatDate, formatNumber } from '../../lib/format';
import { useAction } from '../../lib/mutations';
import { confirmAction } from '../../lib/notify';
import { RecordsSection } from './records/RecordsSection';
const INVALIDATE = [['boxes'], ['journal'], ['plans']];
function usePeopleOptions() {
    const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
    return useMemo(() => (people.data ?? []).map((person) => ({
        value: person.id,
        label: person.active ? person.name : `${person.name} (неактивний)`,
    })), [people.data]);
}
function useOperationOptions() {
    const operations = useQuery({ queryKey: ['operations', 'all'], queryFn: () => operationsApi.list(), staleTime: 60_000 });
    return useMemo(() => (operations.data ?? []).map((operation) => ({ value: String(operation.id), label: operation.name })), [operations.data]);
}
/**
 * The work journal: how much of each operation a worker did on a day. It is built from completed
 * tasks; a row corrected or added here is "вручну" and stays when the journal is rebuilt.
 * Returning a row to the tasks drops the correction.
 */
export function WorkJournalSection() {
    const people = usePeopleOptions();
    const operations = useOperationOptions();
    const [adding, setAdding] = useState(false);
    const sync = useAction(journalApi.sync, {
        invalidate: INVALIDATE,
        success: (result) => `Журнал перераховано, записів: ${result?.saved ?? 0}`,
    });
    const reset = useAction((id) => adminApi.remove('work-journal', id), {
        invalidate: INVALIDATE,
        success: 'Запис знову рахується із завдань',
    });
    const columns = [
        {
            key: 'date',
            label: 'День',
            render: (row) => formatDate(row.date),
            editor: { type: 'date' },
        },
        {
            key: 'userId',
            label: 'Працівник',
            value: (row) => row.worker,
            render: (row) => row.worker,
            editor: { type: 'select', options: people },
        },
        {
            key: 'operationId',
            label: 'Операція',
            value: (row) => row.operation,
            render: (row) => row.operation,
            editor: { type: 'select', options: operations },
        },
        {
            key: 'quantity',
            label: 'Кількість',
            align: 'right',
            render: (row) => _jsx(Text, { fw: 600, children: formatNumber(row.quantity, 2) }),
            editor: { type: 'number', min: 0, step: 1, decimalScale: 2 },
        },
        {
            key: 'manual',
            label: 'Джерело',
            searchable: false,
            render: (row) => row.manual ? (_jsx(Badge, { variant: "light", color: "orange", tt: "none", children: "\u0432\u0440\u0443\u0447\u043D\u0443" })) : (_jsx(Badge, { variant: "light", color: "gray", tt: "none", children: "\u0456\u0437 \u0437\u0430\u0432\u0434\u0430\u043D\u044C" })),
        },
        {
            key: 'note',
            label: 'Примітка',
            render: (row) => row.note || (_jsx(Text, { span: true, c: "dimmed", size: "sm", children: "\u2014" })),
            editor: { type: 'text', placeholder: 'Чому виправлено' },
            hideOnMobile: true,
        },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(RecordsSection, { kind: "work-journal", what: "\u0437\u0430\u043F\u0438\u0441 \u0436\u0443\u0440\u043D\u0430\u043B\u0443", columns: columns, label: (row) => `${row.worker}, ${row.operation}`, searchPlaceholder: "\u041F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A, \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044F, \u043F\u0440\u0438\u043C\u0456\u0442\u043A\u0430", initialFrom: dayjs().startOf('month').format('YYYY-MM-DD'), sortKey: "date", toolbarExtra: _jsxs(_Fragment, { children: [_jsx(Tooltip, { label: "\u041F\u0435\u0440\u0435\u0440\u0430\u0445\u0443\u0432\u0430\u0442\u0438 \u0436\u0443\u0440\u043D\u0430\u043B \u0456\u0437 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u0438\u0445 \u0437\u0430\u0432\u0434\u0430\u043D\u044C, \u044F\u043A\u0449\u043E \u0432 \u043D\u044C\u043E\u043C\u0443 \u0447\u043E\u0433\u043E\u0441\u044C \u0431\u0440\u0430\u043A\u0443\u0454. \u0417\u0430\u043F\u0438\u0441\u0438 \u00AB\u0432\u0440\u0443\u0447\u043D\u0443\u00BB \u043B\u0438\u0448\u0430\u044E\u0442\u044C\u0441\u044F.", children: _jsx(Button, { size: "sm", variant: "light", leftSection: _jsx(IconRefresh, { size: 16 }), loading: sync.pending, onClick: () => void sync.run(undefined).catch(() => undefined), children: "\u041F\u0435\u0440\u0435\u0440\u0430\u0445\u0443\u0432\u0430\u0442\u0438" }) }), _jsx(Button, { size: "sm", leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setAdding(true), children: "\u0414\u043E\u0434\u0430\u0442\u0438" })] }), rowActions: (row) => row.manual ? (_jsx(Tooltip, { label: "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0434\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F \u0456\u0437 \u0437\u0430\u0432\u0434\u0430\u043D\u044C", children: _jsx(ActionIcon, { variant: "subtle", "aria-label": "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0434\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F \u0456\u0437 \u0437\u0430\u0432\u0434\u0430\u043D\u044C", loading: reset.pending, onClick: async () => {
                            const confirmed = await confirmAction({
                                title: 'Повернути запис до завдань?',
                                message: `Ручне виправлення «${row.worker}, ${row.operation}» за ${formatDate(row.date)} буде скасовано: день перерахується із завершених завдань.`,
                                confirmLabel: 'Повернути',
                            });
                            if (confirmed)
                                await reset.run(row.id).catch(() => undefined);
                        }, children: _jsx(IconArrowBackUp, { size: 18 }) }) })) : null }), _jsx(AddEntry, { opened: adding, onClose: () => setAdding(false), people: people, operations: operations })] }));
}
function AddEntry({ opened, onClose, people, operations, }) {
    const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
    const [userId, setUserId] = useState(null);
    const [operationId, setOperationId] = useState(null);
    const [quantity, setQuantity] = useState('');
    const [note, setNote] = useState('');
    const add = useAction(adminApi.addJournal, { invalidate: INVALIDATE, success: 'Запис додано' });
    const ready = Boolean(date && userId && operationId && quantity !== '' && Number(quantity) >= 0);
    const submit = async () => {
        if (!ready)
            return;
        try {
            await add.run({ date: date, userId: userId, operationId: Number(operationId), quantity: Number(quantity), note });
            setQuantity('');
            setNote('');
            onClose();
        }
        catch {
            /* already reported */
        }
    };
    return (_jsx(Modal, { opened: opened, onClose: onClose, title: "\u041D\u043E\u0432\u0438\u0439 \u0437\u0430\u043F\u0438\u0441 \u0436\u0443\u0440\u043D\u0430\u043B\u0443", centered: true, children: _jsxs(Stack, { gap: "sm", children: [_jsx(Text, { size: "sm", c: "dimmed", children: "\u0417\u0430\u043F\u0438\u0441 \u0431\u0443\u0434\u0435 \u043F\u043E\u0437\u043D\u0430\u0447\u0435\u043D\u043E \u00AB\u0432\u0440\u0443\u0447\u043D\u0443\u00BB. \u042F\u043A\u0449\u043E \u0437\u0430 \u0446\u0435\u0439 \u0434\u0435\u043D\u044C \u0443 \u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0430 \u0432\u0436\u0435 \u0454 \u0442\u0430\u043A\u0430 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u044F \u0456\u0437 \u0437\u0430\u0432\u0434\u0430\u043D\u044C, \u0457\u0457 \u0437\u0430\u043C\u0456\u043D\u0438\u0442\u044C \u0446\u0435\u0439 \u0437\u0430\u043F\u0438\u0441." }), _jsx(DateInput, { label: "\u0414\u0435\u043D\u044C", value: date, onChange: setDate, valueFormat: "DD.MM.YYYY", maxDate: new Date(), required: true }), _jsx(Select, { label: "\u041F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A", data: people, value: userId, onChange: setUserId, searchable: true, required: true }), _jsx(Select, { label: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u044F", data: operations, value: operationId, onChange: setOperationId, searchable: true, required: true }), _jsx(NumberInput, { label: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", value: quantity, onChange: setQuantity, min: 0, decimalScale: 2, required: true }), _jsx(TextInput, { label: "\u041F\u0440\u0438\u043C\u0456\u0442\u043A\u0430", placeholder: "\u0427\u043E\u043C\u0443 \u0434\u043E\u0434\u0430\u043D\u043E", value: note, onChange: (event) => setNote(event.currentTarget.value) }), _jsxs(Group, { justify: "flex-end", mt: "xs", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { onClick: () => void submit(), disabled: !ready, loading: add.pending, children: "\u0414\u043E\u0434\u0430\u0442\u0438" })] })] }) }));
}
