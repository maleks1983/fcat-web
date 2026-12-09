import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { Anchor, Text } from '@mantine/core';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDate } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';
const KEY = ['orders', 'admin-clients'];
/** Clients: names and phones corrected in place; one without orders can be deleted. */
export function ClientsSection() {
    const clients = useQuery({ queryKey: KEY, queryFn: adminApi.clients });
    const save = useAction(({ id, field, value }) => adminApi.patch('clients', id, field, value), { invalidate: [['orders']], success: 'Збережено' });
    const remove = useDelete((id) => adminApi.remove('clients', id), { invalidate: [['orders']], what: 'клієнта' });
    const columns = [
        { key: 'lastName', label: 'Прізвище', editor: { type: 'text' } },
        { key: 'firstName', label: "Ім'я", editor: { type: 'text' } },
        { key: 'secondName', label: 'По батькові', editor: { type: 'text' }, hideOnMobile: true },
        {
            key: 'phone',
            label: 'Телефон',
            editor: { type: 'text' },
            render: (client) => (_jsx(Text, { size: "sm", ff: "monospace", children: client.phone })),
        },
        {
            key: 'orders',
            label: 'Замовлень',
            align: 'right',
            searchable: false,
            render: (client) => client.orders ? (_jsx(Anchor, { component: Link, to: `/orders?client=${encodeURIComponent(client.phone)}`, size: "sm", fw: 600, children: client.orders })) : (_jsx(Text, { span: true, c: "dimmed", size: "sm", children: "0" })),
        },
        {
            key: 'lastShipmentDate',
            label: 'Останнє',
            render: (client) => formatDate(client.lastShipmentDate),
            searchable: false,
            hideOnMobile: true,
        },
    ];
    return (_jsx(DataTable, { rows: clients.data, loading: clients.isLoading, error: clients.error, columns: columns, rowKey: (client) => client.id, tableId: "admin-clients", cardTitle: (client) => (_jsxs(Text, { fw: 700, children: [client.lastName, " ", client.firstName] })), searchPlaceholder: "\u041F\u0440\u0456\u0437\u0432\u0438\u0449\u0435, \u0456\u043C'\u044F, \u0442\u0435\u043B\u0435\u0444\u043E\u043D", pageSize: 50, onCellSave: (client, field, value) => save.run({ id: client.id, field, value }).then(() => undefined), rowActions: (client) => client.orders === 0 ? (_jsx(RowActions, { onDelete: () => remove(client.id, `${client.lastName} ${client.firstName}`) })) : null }));
}
