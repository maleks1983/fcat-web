import { useQuery } from '@tanstack/react-query';
import { Anchor, Text } from '@mantine/core';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints';
import type { AdminClient } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDate } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';

const KEY = ['orders', 'admin-clients'];

/** Clients: names and phones corrected in place; one without orders can be deleted. */
export function ClientsSection() {
  const clients = useQuery({ queryKey: KEY, queryFn: adminApi.clients });
  const save = useAction(
    ({ id, field, value }: { id: number; field: string; value: unknown }) => adminApi.patch('clients', id, field, value),
    { invalidate: [['orders']], success: 'Збережено' },
  );
  const remove = useDelete((id: number) => adminApi.remove('clients', id), { invalidate: [['orders']], what: 'клієнта' });

  const columns: Column<AdminClient>[] = [
    { key: 'lastName', label: 'Прізвище', editor: { type: 'text' } },
    { key: 'firstName', label: "Ім'я", editor: { type: 'text' } },
    { key: 'secondName', label: 'По батькові', editor: { type: 'text' }, hideOnMobile: true },
    {
      key: 'phone',
      label: 'Телефон',
      editor: { type: 'text' },
      render: (client) => (
        <Text size="sm" ff="monospace">
          {client.phone}
        </Text>
      ),
    },
    {
      key: 'orders',
      label: 'Замовлень',
      align: 'right',
      searchable: false,
      render: (client) =>
        client.orders ? (
          <Anchor component={Link} to={`/orders?client=${encodeURIComponent(client.phone)}`} size="sm" fw={600}>
            {client.orders}
          </Anchor>
        ) : (
          <Text span c="dimmed" size="sm">
            0
          </Text>
        ),
    },
    {
      key: 'lastShipmentDate',
      label: 'Останнє',
      render: (client) => formatDate(client.lastShipmentDate),
      searchable: false,
      hideOnMobile: true,
    },
  ];

  return (
    <DataTable
      rows={clients.data}
      loading={clients.isLoading}
      error={clients.error}
      columns={columns}
      rowKey={(client) => client.id}
      tableId="admin-clients"
      cardTitle={(client) => (
        <Text fw={700}>
          {client.lastName} {client.firstName}
        </Text>
      )}
      searchPlaceholder="Прізвище, ім'я, телефон"
      pageSize={50}
      onCellSave={(client, field, value) => save.run({ id: client.id, field, value }).then(() => undefined)}
      rowActions={(client) =>
        client.orders === 0 ? (
          <RowActions onDelete={() => remove(client.id, `${client.lastName} ${client.firstName}`)} />
        ) : null
      }
    />
  );
}
