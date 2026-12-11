import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Anchor,
  Badge,
  Button,
  Group,
  Modal,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints';
import type { AdminClient, ClientSave, ClientType } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDate } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';

const KEY = ['orders', 'admin-clients'];

const TYPE_LABELS: Record<ClientType, string> = { PERSON: 'Фізична особа', COMPANY: 'Юридична особа' };
const TYPE_OPTIONS = [
  { value: 'PERSON', label: TYPE_LABELS.PERSON },
  { value: 'COMPANY', label: TYPE_LABELS.COMPANY },
];

type TypeFilter = 'all' | ClientType;

const typeOf = (client: AdminClient): ClientType => client.clientType ?? 'PERSON';
const personName = (client: AdminClient) => [client.lastName, client.firstName].filter(Boolean).join(' ');
/** How a client is named: a company by its name, a person by surname and name. */
const clientName = (client: AdminClient) =>
  typeOf(client) === 'COMPANY' && client.companyName ? client.companyName : personName(client);

/**
 * Clients: private persons and companies. Added and edited in a form (or field by field in the
 * table); one without orders can be deleted.
 */
export function ClientsSection() {
  const [editing, setEditing] = useState<AdminClient | 'new' | null>(null);
  const [filter, setFilter] = useState<TypeFilter>('all');
  const clients = useQuery({ queryKey: KEY, queryFn: adminApi.clients });
  const save = useAction(
    ({ id, field, value }: { id: number; field: string; value: unknown }) => adminApi.patch('clients', id, field, value),
    { invalidate: [['orders']], success: 'Збережено' },
  );
  const remove = useDelete((id: number) => adminApi.remove('clients', id), { invalidate: [['orders']], what: 'клієнта' });

  const all = clients.data;
  const companies = (all ?? []).filter((client) => typeOf(client) === 'COMPANY').length;
  const rows = all?.filter((client) => filter === 'all' || typeOf(client) === filter);

  const columns: Column<AdminClient>[] = [
    {
      key: 'clientType',
      label: 'Тип',
      value: typeOf,
      editor: { type: 'select', options: TYPE_OPTIONS },
      render: (client) =>
        typeOf(client) === 'COMPANY' ? (
          <Badge variant="light" color="violet">
            Юр. особа
          </Badge>
        ) : (
          <Badge variant="light" color="gray">
            Фіз. особа
          </Badge>
        ),
      searchable: false,
    },
    {
      key: 'companyName',
      label: 'Назва',
      editor: (client) => (typeOf(client) === 'COMPANY' ? { type: 'text' } : null),
      render: (client) => client.companyName ?? '',
    },
    { key: 'edrpou', label: 'ЄДРПОУ', editor: (client) => (typeOf(client) === 'COMPANY' ? { type: 'text' } : null), hidden: true },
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
    { key: 'email', label: 'Email', editor: { type: 'text' }, hideOnMobile: true, hidden: true },
    { key: 'address', label: 'Адреса', editor: { type: 'text' }, hideOnMobile: true, hidden: true },
    { key: 'note', label: 'Примітка', editor: { type: 'text' }, hideOnMobile: true, hidden: true },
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
    <>
      <DataTable
        rows={rows}
        loading={clients.isLoading}
        error={clients.error}
        columns={columns}
        rowKey={(client) => client.id}
        tableId="admin-clients"
        cardTitle={(client) => <Text fw={700}>{clientName(client)}</Text>}
        searchPlaceholder="Назва, прізвище, ім'я, телефон, ЄДРПОУ"
        pageSize={50}
        onCellSave={(client, field, value) => save.run({ id: client.id, field, value }).then(() => undefined)}
        rowActions={(client) => (
          <RowActions
            onEdit={() => setEditing(client)}
            onDelete={client.orders === 0 ? () => remove(client.id, clientName(client)) : undefined}
          />
        )}
        toolbar={
          <Group gap="sm">
            <SegmentedControl
              value={filter}
              onChange={(value) => setFilter(value as TypeFilter)}
              data={[
                { value: 'all', label: `Усі ${all?.length ?? ''}`.trim() },
                { value: 'PERSON', label: `Фізичні ${all ? all.length - companies : ''}`.trim() },
                { value: 'COMPANY', label: `Юридичні ${all ? companies : ''}`.trim() },
              ]}
            />
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Додати клієнта
            </Button>
          </Group>
        }
      />
      {editing && <ClientForm client={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function toSave(client: AdminClient | null): ClientSave {
  return {
    clientType: client ? typeOf(client) : 'PERSON',
    companyName: client?.companyName ?? '',
    edrpou: client?.edrpou ?? '',
    lastName: client?.lastName ?? '',
    firstName: client?.firstName ?? '',
    secondName: client?.secondName ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    address: client?.address ?? '',
    note: client?.note ?? '',
  };
}

function ClientForm({ client, onClose }: { client: AdminClient | null; onClose: () => void }) {
  const save = useAction(
    async (dto: ClientSave) => {
      if (client) await adminApi.saveClient(client.id, dto);
      else await adminApi.createClient(dto);
    },
    { invalidate: [['orders']], success: client ? 'Клієнта збережено' : 'Клієнта додано' },
  );
  const form = useForm<ClientSave>({
    initialValues: toSave(client),
    validate: {
      companyName: (value, values) =>
        values.clientType === 'COMPANY' && !value.trim() ? 'Вкажіть назву юридичної особи' : null,
      edrpou: (value, values) =>
        values.clientType === 'COMPANY' && value.trim() && !/^\d{8}$/.test(value.replace(/\s/g, ''))
          ? 'Код ЄДРПОУ: 8 цифр'
          : null,
      lastName: (value) => (value.trim() ? null : 'Вкажіть прізвище'),
      firstName: (value) => (value.trim() ? null : "Вкажіть ім'я"),
      phone: (value) => {
        const digits = value.replace(/[\s()+-]/g, '');
        if (!digits) return 'Вкажіть телефон';
        return /^\d{1,15}$/.test(digits) ? null : 'Лише цифри, не більше 15';
      },
      email: (value) => (!value.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim()) ? null : 'Невірна пошта'),
    },
  });
  const company = form.values.clientType === 'COMPANY';

  return (
    <Modal opened onClose={onClose} title={client ? 'Клієнт' : 'Новий клієнт'} size="lg">
      <form
        onSubmit={form.onSubmit(async (values) => {
          // A person has no company details: they are not kept if the type was switched.
          const dto = company ? values : { ...values, companyName: '', edrpou: '' };
          try {
            await save.run(dto);
            onClose();
          } catch {
            /* shown */
          }
        })}
      >
        <Stack>
          <SegmentedControl data={TYPE_OPTIONS} {...form.getInputProps('clientType')} />
          {company && (
            <SimpleGrid cols={{ base: 1, xs: 3 }}>
              <TextInput
                label="Назва"
                placeholder="ТОВ «…»"
                withAsterisk
                style={{ gridColumn: 'span 2' }}
                {...form.getInputProps('companyName')}
              />
              <TextInput label="Код ЄДРПОУ" placeholder="8 цифр" inputMode="numeric" {...form.getInputProps('edrpou')} />
            </SimpleGrid>
          )}
          {company && (
            <Text size="sm" fw={600} mb={-8}>
              Контактна особа
            </Text>
          )}
          <SimpleGrid cols={{ base: 1, xs: 3 }}>
            <TextInput label="Прізвище" withAsterisk {...form.getInputProps('lastName')} />
            <TextInput label="Ім'я" withAsterisk {...form.getInputProps('firstName')} />
            <TextInput label="По батькові" {...form.getInputProps('secondName')} />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, xs: 2 }}>
            <TextInput
              label="Телефон"
              withAsterisk
              placeholder="380501112233"
              inputMode="tel"
              {...form.getInputProps('phone')}
            />
            <TextInput label="Email" placeholder="name@example.com" inputMode="email" {...form.getInputProps('email')} />
          </SimpleGrid>
          <TextInput
            label="Адреса"
            placeholder={company ? 'Юридична або поштова адреса' : 'Місто, вулиця або відділення'}
            {...form.getInputProps('address')}
          />
          <Textarea label="Примітка" autosize minRows={2} maxRows={6} {...form.getInputProps('note')} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              {client ? 'Зберегти' : 'Додати'}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
