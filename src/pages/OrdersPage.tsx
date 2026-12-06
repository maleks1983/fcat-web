import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Chip,
  Divider,
  Group,
  Loader,
  Modal,
  NumberInput,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconPlus } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { keys, orderUpdateFrom, ordersApi, productsApi } from '../api/endpoints';
import type { Order, OrderStatus, OrderUpdate } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { OrderStatusBadge, PageHeader, RowActions } from '../components/common';
import { ORDER_STATUS_LABELS, toOptions } from '../lib/labels';
import { formatDate, toIsoDate } from '../lib/format';
import { useAction, useDelete } from '../lib/mutations';

const STATUS_OPTIONS = toOptions(ORDER_STATUS_LABELS);
const CLOSED: OrderStatus[] = ['COMPLETED', 'CANCELLED', 'DELIVERED'];

type Filter = 'active' | 'all' | OrderStatus;

const idOrNull = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));

export default function OrdersPage() {
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list });
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const [filter, setFilter] = useState<Filter>('active');
  const [editing, setEditing] = useState<Order | 'new' | null>(null);

  const productOptions = useMemo(
    () => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [products.data],
  );

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const order of orders.data ?? []) result[order.status] = (result[order.status] ?? 0) + 1;
    return result;
  }, [orders.data]);

  const rows = useMemo(() => {
    const list = orders.data ?? [];
    if (filter === 'all') return list;
    if (filter === 'active') return list.filter((o) => !CLOSED.includes(o.status));
    return list.filter((o) => o.status === filter);
  }, [orders.data, filter]);

  // One field changed in the table: load the whole order, change that field, send it all back.
  const updateField = useAction(
    async ({ order, key, value }: { order: Order; key: string; value: unknown }) => {
      const details = await ordersApi.get(order.id);
      const dto: OrderUpdate = orderUpdateFrom(details, order.productId);
      if (key === 'productId') dto.productId = idOrNull(value);
      else (dto as unknown as Record<string, unknown>)[key] = value;
      return ordersApi.update(order.id, dto);
    },
    { invalidate: [keys.orders, ['plans']], success: 'Збережено' },
  );
  const remove = useDelete(ordersApi.remove, { invalidate: [keys.orders], what: 'замовлення' });

  const columns: Column<Order>[] = [
    {
      key: 'trackingNumberIn',
      label: 'ТТН вхідна',
      hideOnMobile: true, // it is the card title
      render: (o) => (
        <Text size="sm" fw={600} ff="monospace">
          {o.trackingNumberIn ?? '—'}
        </Text>
      ),
    },
    {
      key: 'status',
      label: 'Статус',
      editor: { type: 'select', options: STATUS_OPTIONS },
      render: (o) => <OrderStatusBadge status={o.status} active={o.activeOperationStatus} />,
    },
    {
      key: 'clientName',
      label: 'Клієнт',
      render: (o) => (
        <Stack gap={0}>
          <Text size="sm">{o.clientName || '—'}</Text>
          {o.clientPhone && (
            <Text size="xs" c="dimmed">
              {o.clientPhone}
            </Text>
          )}
        </Stack>
      ),
      value: (o) => `${o.clientName ?? ''} ${o.clientPhone ?? ''}`,
    },
    {
      key: 'productId',
      label: 'Продукт',
      value: (o) => (o.productId ? String(o.productId) : null),
      render: (o) => o.productName || <Text c="dimmed" span>—</Text>,
      editor: { type: 'select', options: productOptions, clearable: true },
    },
    { key: 'quantity', label: 'К-сть', editor: { type: 'number', min: 1 }, align: 'right', width: 90 },
    {
      key: 'shipmentDate',
      label: 'Відправлено нам',
      editor: { type: 'date' },
      render: (o) => formatDate(o.shipmentDate),
      hideOnMobile: true,
    },
    {
      key: 'receivedDate',
      label: 'Отримано',
      editor: { type: 'date' },
      render: (o) => formatDate(o.receivedDate),
    },
    {
      key: 'returnShipmentDate',
      label: 'Відправлено клієнту',
      editor: { type: 'date' },
      render: (o) => formatDate(o.returnShipmentDate),
      hideOnMobile: true,
    },
    {
      key: 'trackingNumberOut',
      label: 'ТТН вихідна',
      editor: { type: 'number', min: 0 },
      render: (o) => (o.trackingNumberOut ? <Text size="sm" ff="monospace">{o.trackingNumberOut}</Text> : '—'),
    },
    {
      key: 'description',
      wrap: true,
      label: 'Опис',
      editor: { type: 'textarea' },
      render: (o) => (
        <Text size="sm" lineClamp={2} maw={260}>
          {o.description || '—'}
        </Text>
      ),
      hideOnMobile: true,
    },
  ];

  const chips: { value: Filter; label: string; count?: number }[] = [
    { value: 'active', label: 'Активні', count: (orders.data ?? []).filter((o) => !CLOSED.includes(o.status)).length },
    ...STATUS_OPTIONS.filter((option) => counts[option.value]).map((option) => ({
      value: option.value as Filter,
      label: option.label,
      count: counts[option.value],
    })),
    { value: 'all', label: 'Усі', count: orders.data?.length },
  ];

  return (
    <>
      <PageHeader
        title="Замовлення"
        description="Замовлення клієнтів на кастомізацію плат"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Нове замовлення
          </Button>
        }
      />
      <ScrollArea type="never" mb="md">
        <Chip.Group value={filter} onChange={(value) => setFilter(value as Filter)}>
          <Group gap="xs" wrap="nowrap">
            {chips.map((chip) => (
              <Chip key={chip.value} value={chip.value} variant="light" size="sm">
                {chip.label}
                {chip.count !== undefined && (
                  <Text span c="dimmed" ml={6} size="xs">
                    {chip.count}
                  </Text>
                )}
              </Chip>
            ))}
          </Group>
        </Chip.Group>
      </ScrollArea>
      <DataTable
        rows={orders.data ? rows : undefined}
        loading={orders.isLoading}
        error={orders.error}
        columns={columns}
        rowKey={(o) => o.id}
        cardTitle={(o) => (
          <Text fw={700} ff="monospace">
            №{o.trackingNumberIn ?? o.id}
          </Text>
        )}
        initialSort={{ key: 'trackingNumberIn', direction: 'desc' }}
        searchPlaceholder="ТТН, клієнт, телефон, продукт"
        onCellSave={(order, key, value) => updateField.run({ order, key, value }).then(() => undefined)}
        rowActions={(o) => (
          <RowActions
            onEdit={() => setEditing(o)}
            onDelete={() => remove(o.id, `№${o.trackingNumberIn ?? o.id}`)}
          />
        )}
      />
      {editing === 'new' && <OrderCreateForm products={productOptions} onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <OrderEditForm order={editing} products={productOptions} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

type Options = { value: string; label: string }[];

function ClientFields({ form }: { form: { getInputProps: (path: string) => object; setFieldValue: (path: string, value: string) => void; values: { clientPhone: string } } }) {
  const [looking, setLooking] = useState(false);

  // When a known phone is typed, fill in the client's name.
  const lookup = async () => {
    const phone = form.values.clientPhone.replace(/[\s()-]/g, '');
    if (phone.length < 10) return;
    setLooking(true);
    const client = await ordersApi.lookupClient(phone);
    setLooking(false);
    if (client) {
      form.setFieldValue('clientLastName', client.lastName ?? '');
      form.setFieldValue('clientFirstName', client.firstName ?? '');
      form.setFieldValue('clientSecondName', client.secondName ?? '');
    }
  };

  return (
    <>
      <Divider label="Клієнт" labelPosition="left" />
      <TextInput
        label="Телефон"
        inputMode="tel"
        placeholder="380…"
        rightSection={looking ? <Loader size={14} /> : null}
        {...form.getInputProps('clientPhone')}
        onBlur={() => void lookup()}
      />
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <TextInput label="Прізвище" {...form.getInputProps('clientLastName')} />
        <TextInput label="Ім'я" {...form.getInputProps('clientFirstName')} />
        <TextInput label="По батькові" {...form.getInputProps('clientSecondName')} />
      </SimpleGrid>
    </>
  );
}

function OrderCreateForm({ products, onClose }: { products: Options; onClose: () => void }) {
  const isPhone = useMediaQuery('(max-width: 36em)');
  const save = useAction(ordersApi.create, { invalidate: [keys.orders], success: 'Замовлення створено' });
  const form = useForm({
    initialValues: {
      trackingNumberIn: '' as number | '',
      shipmentDate: new Date() as Date | null,
      quantity: 1 as number | '',
      productId: null as string | null,
      description: '',
      clientPhone: '',
      clientLastName: '',
      clientFirstName: '',
      clientSecondName: '',
    },
    validate: {
      trackingNumberIn: (value) => (value ? null : 'Вкажіть номер ТТН'),
      quantity: (value) => (Number(value) > 0 ? null : 'Кількість має бути більше 0'),
    },
  });

  return (
    <Modal opened onClose={onClose} title="Нове замовлення" size="lg" fullScreen={isPhone}>
      <form
        onSubmit={form.onSubmit(async (v) => {
          try {
            await save.run({
              trackingNumberIn: Number(v.trackingNumberIn),
              shipmentDate: toIsoDate(v.shipmentDate),
              quantity: Number(v.quantity),
              productId: idOrNull(v.productId),
              description: v.description || null,
              clientPhone: v.clientPhone.replace(/[\s()-]/g, '') || null,
              clientLastName: v.clientLastName || null,
              clientFirstName: v.clientFirstName || null,
              clientSecondName: v.clientSecondName || null,
            });
            onClose();
          } catch {
            /* shown */
          }
        })}
      >
        <Stack>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <NumberInput
              label="ТТН вхідна"
              withAsterisk
              hideControls
              allowDecimal={false}
              {...form.getInputProps('trackingNumberIn')}
            />
            <DateInput label="Дата відправлення нам" valueFormat="DD.MM.YYYY" {...form.getInputProps('shipmentDate')} />
            <Select label="Продукт" data={products} searchable clearable {...form.getInputProps('productId')} />
            <NumberInput label="Кількість" withAsterisk min={1} {...form.getInputProps('quantity')} />
          </SimpleGrid>
          <Textarea label="Опис" autosize minRows={2} {...form.getInputProps('description')} />
          <ClientFields form={form as never} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Створити
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

function OrderEditForm({ order, products, onClose }: { order: Order; products: Options; onClose: () => void }) {
  const isPhone = useMediaQuery('(max-width: 36em)');
  const details = useQuery({ queryKey: keys.order(order.id), queryFn: () => ordersApi.get(order.id), staleTime: 0 });

  return (
    <Modal
      opened
      onClose={onClose}
      title={`Замовлення №${order.trackingNumberIn ?? order.id}`}
      size="xl"
      fullScreen={isPhone}
    >
      {details.isLoading || !details.data ? (
        <Group justify="center" py="xl">
          {details.error ? <Text c="red">{(details.error as Error).message}</Text> : <Loader />}
        </Group>
      ) : (
        <OrderEditFields initial={orderUpdateFrom(details.data, order.productId)} order={order} products={products} onClose={onClose} />
      )}
    </Modal>
  );
}

const dateOrNull = (value: string | null) => (value ? dayjs(value).toDate() : null);

function OrderEditFields({
  initial,
  order,
  products,
  onClose,
}: {
  initial: OrderUpdate;
  order: Order;
  products: Options;
  onClose: () => void;
}) {
  const save = useAction((dto: OrderUpdate) => ordersApi.update(order.id, dto), {
    invalidate: [keys.orders, ['plans']],
    success: 'Замовлення збережено',
  });

  const form = useForm({
    initialValues: {
      status: initial.status as string | null,
      productId: initial.productId ? String(initial.productId) : (null as string | null),
      quantity: (initial.quantity ?? 1) as number | '',
      shipmentDate: dateOrNull(initial.shipmentDate),
      receivedDate: dateOrNull(initial.receivedDate),
      startWorkDate: dateOrNull(initial.startWorkDate),
      returnShipmentDate: dateOrNull(initial.returnShipmentDate),
      trackingNumberOut: (initial.trackingNumberOut ?? '') as number | '',
      addressToDelivery: initial.addressToDelivery ?? '',
      description: initial.description ?? '',
      clientPhone: initial.clientPhone ?? '',
      clientLastName: initial.clientLastName ?? '',
      clientFirstName: initial.clientFirstName ?? '',
      clientSecondName: initial.clientSecondName ?? '',
    },
  });

  return (
    <form
      onSubmit={form.onSubmit(async (v) => {
        try {
          await save.run({
            status: (v.status as OrderStatus) ?? null,
            productId: idOrNull(v.productId),
            quantity: Number(v.quantity) || 1,
            shipmentDate: toIsoDate(v.shipmentDate),
            receivedDate: toIsoDate(v.receivedDate),
            startWorkDate: toIsoDate(v.startWorkDate),
            returnShipmentDate: toIsoDate(v.returnShipmentDate),
            trackingNumberOut: v.trackingNumberOut === '' ? null : Number(v.trackingNumberOut),
            addressToDelivery: v.addressToDelivery || null,
            description: v.description || null,
            clientPhone: v.clientPhone.replace(/[\s()-]/g, '') || null,
            clientLastName: v.clientLastName,
            clientFirstName: v.clientFirstName,
            clientSecondName: v.clientSecondName,
          });
          onClose();
        } catch {
          /* shown */
        }
      })}
    >
      <Stack>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Select label="Статус" data={STATUS_OPTIONS} allowDeselect={false} {...form.getInputProps('status')} />
          <Select label="Продукт" data={products} searchable clearable {...form.getInputProps('productId')} />
          <NumberInput label="Кількість" min={1} {...form.getInputProps('quantity')} />
        </SimpleGrid>

        <Divider label="Дати" labelPosition="left" />
        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <DateInput label="Відправлено нам" valueFormat="DD.MM.YYYY" clearable {...form.getInputProps('shipmentDate')} />
          <DateInput label="Отримано" valueFormat="DD.MM.YYYY" clearable {...form.getInputProps('receivedDate')} />
          <DateInput label="Початок роботи" valueFormat="DD.MM.YYYY" clearable {...form.getInputProps('startWorkDate')} />
          <DateInput
            label="Відправлено клієнту"
            valueFormat="DD.MM.YYYY"
            clearable
            {...form.getInputProps('returnShipmentDate')}
          />
        </SimpleGrid>

        <Divider label="Доставка" labelPosition="left" />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NumberInput
            label="ТТН вихідна"
            hideControls
            allowDecimal={false}
            {...form.getInputProps('trackingNumberOut')}
          />
          <TextInput label="Адреса доставки" {...form.getInputProps('addressToDelivery')} />
        </SimpleGrid>
        <Textarea label="Опис" autosize minRows={2} {...form.getInputProps('description')} />

        <ClientFields form={form as never} />

        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button type="submit" loading={save.pending}>
            Зберегти
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
