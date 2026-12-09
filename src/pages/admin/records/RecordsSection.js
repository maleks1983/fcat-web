import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Group, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys } from '../../../api/endpoints';
import { DataTable } from '../../../components/DataTable';
import { RowActions } from '../../../components/common';
import { loadFullPeriod } from '../../../lib/fullPeriod';
import { useAction, useDelete } from '../../../lib/mutations';
const iso = (date) => date.format('YYYY-MM-DD');
/**
 * A table of records written by the flashing stations, for one period (a week by default).
 * Every cell with an editor saves on its own; a row can be deleted.
 */
export function RecordsSection({ kind, what, columns, label, searchPlaceholder, initialFrom, sortKey = 'createdAt', toolbarExtra, rowActions, }) {
    const [range, setRange] = useState([
        initialFrom ?? iso(dayjs().subtract(6, 'day')),
        iso(dayjs()),
    ]);
    const [from, to] = range;
    const ready = Boolean(from && to);
    const records = useQuery({
        queryKey: keys.boxes('admin', kind, from, to),
        queryFn: ({ signal }) => loadFullPeriod((first, last) => adminApi.records(kind, first, last), from, to, signal),
        enabled: ready,
    });
    const save = useAction(({ id, field, value }) => adminApi.patch(kind, id, field, value), { invalidate: [['boxes'], ['plans'], ['journal']], success: 'Збережено' });
    const remove = useDelete((id) => adminApi.remove(kind, id), { invalidate: [['boxes']], what });
    return (_jsx(_Fragment, { children: _jsx(DataTable, { rows: records.data?.rows, loading: records.isLoading, error: records.error, columns: columns, rowKey: (row) => row.id, tableId: `admin-${kind}`, searchPlaceholder: searchPlaceholder, pageSize: 50, initialSort: { key: sortKey, direction: 'desc' }, onCellSave: (row, field, value) => save.run({ id: row.id, field, value }).then(() => undefined), rowActions: rowActions ?? ((row) => _jsx(RowActions, { onDelete: () => remove(row.id, label(row)) })), toolbar: _jsxs(Group, { gap: "xs", wrap: "nowrap", children: [_jsx(DatePickerInput, { type: "range", allowSingleDateInRange: true, value: range, onChange: setRange, valueFormat: "DD.MM.YYYY", leftSection: _jsx(IconCalendar, { size: 16 }), maxDate: new Date(), w: 230, "aria-label": "\u041F\u0435\u0440\u0456\u043E\u0434" }), toolbarExtra, records.data && (_jsxs(Text, { size: "sm", c: "dimmed", style: { whiteSpace: 'nowrap' }, children: [records.data.rows.length, records.data.truncated && '+', " \u0437\u0430\u043F."] }))] }) }) }));
}
