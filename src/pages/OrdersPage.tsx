import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Anchor,
  Badge,
  Button,
  Card,
  Chip,
  CloseButton,
  Divider,
  Group,
  Loader,
  Modal,
  NumberInput,
  ScrollArea,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconHistory, IconMessage2, IconPlus, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { Link, useSearchParams } from 'react-router';
import { keys, orderUpdateFrom, ordersApi, plansApi, productsApi } from '../api/endpoints';
import type { ClientType, DatePlan, Order, OrderStatus, OrderUpdate } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { OrderStatusBadge, PageHeader, RowActions } from '../components/common';
import { ORDER_STATUS_LABELS, WORK_COLORS, toOptions, workLabel } from '../lib/labels';
import { formatAs, formatDate, parseDate, toDateValue, toIsoDate } from '../lib/format';
import { useAction, useDelete } from '../lib/mutations';
import { OrderTiles, PeriodFilter, TrackLink } from './orders/OrderFilters';
import { CLOSED, inGroup, inPeriod } from './orders/orderGroups';
import type { DateField, Group4, Period } from './orders/orderGroups';

const STATUS_OPTIONS = toOptions(ORDER_STATUS_LABELS);

/** The comment field in the order forms: bold, like the comment in the table. */
const COMMENT_STYLES = { input: { fontWeight: 700 } };

const CLIENT_TYPE_LABELS: Record<ClientType, string> = { PERSON: 'Фізична особа', COMPANY: 'Юридична особа' };
const CLIENT_TYPE_OPTIONS = toOptions(CLIENT_TYPE_LABELS);

type Filter = 'active' | 'all' | OrderStatus;

/** The order's own dates, each also available as a column of its own. */
const DATE_COLUMNS: [DateField, string][] = [
  ['shipmentDate', 'Відправлено нам'],
  ['receivedDate', 'Отримано'],
  ['startWorkDate', 'Початок роботи'],
  ['returnShipmentDate', 'Відправлено клієнту'],
];

const dash = (
  <Text size="sm" c="dimmed" span>
    —
  </Text>
);

const mono = (value: number | null) =>
  value === null ? (
    dash
  ) : (
    <Text size="sm" ff="monospace" span>
      {value}
    </Text>
  );

const idOrNull = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));

export default function OrdersPage() {
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list });
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const [filter, setFilter] = useState<Filter>('active');
  const [group, setGroup] = useState<Group4 | null>(null);
  const [client, setClient] = useState<{ phone: string | null; name: string | null } | null>(null);
  const [params, setParams] = useSearchParams();

  // /orders?client=<phone> (from the clients table) shows that client's orders, closed ones too.
  // The state follows the link while rendering; the effect below only takes the link off the URL.
  const clientParam = params.get('client');
  const [seenClientParam, setSeenClientParam] = useState<string | null>(null);
  if (clientParam !== seenClientParam) {
    setSeenClientParam(clientParam);
    if (clientParam) {
      setClient({ phone: clientParam, name: null });
      setFilter('all');
    }
  }
  useEffect(() => {
    if (!clientParam) return;
    setParams((current) => {
      current.delete('client');
      return current;
    }, { replace: true });
  }, [clientParam, setParams]);
  const [period, setPeriod] = useState<Period | null>(null);
  const [editing, setEditing] = useState<Order | 'new' | null>(null);

  // /orders?open=<id> (from the home page) opens that order's window once the list is loaded.
  const openId = Number(params.get('open')) || 0; // 0 also for a bad value (NaN never equals itself)
  const openKey = orders.data ? openId : 0;
  const [seenOpenKey, setSeenOpenKey] = useState(0);
  if (openKey !== seenOpenKey) {
    setSeenOpenKey(openKey);
    const order = openKey ? orders.data?.find((o) => o.id === openKey) : undefined;
    if (order) setEditing(order);
  }
  useEffect(() => {
    if (!openId || !orders.data) return;
    setParams((current) => {
      current.delete('open');
      return current;
    }, { replace: true });
  }, [openId, orders.data, setParams]);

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
    let list = orders.data ?? [];
    if (filter === 'active') list = list.filter((o) => !CLOSED.includes(o.status));
    else if (filter !== 'all') list = list.filter((o) => o.status === filter);
    if (group) list = list.filter(inGroup[group]);
    if (client) {
      list = list.filter((o) =>
        client.phone ? o.clientPhone === client.phone : (o.clientName ?? '') === (client.name ?? ''),
      );
    }
    if (period) list = list.filter((o) => inPeriod(o, period));
    return list;
  }, [orders.data, filter, group, client, period]);

  // A tile or a client looks through every order, closed ones too.
  const showGroup = (value: Group4 | null) => {
    setGroup(value);
    if (value) setFilter('all');
  };
  const showClient = (order: Order) => {
    setClient({ phone: order.clientPhone, name: order.clientName });
    setFilter('all');
  };

  // One field changed in the table: load the whole order, change that field, send it all back.
  const updateField = useAction(
    async ({ order, key, value }: { order: Order; key: string; value: unknown }) => {
      const details = await ordersApi.get(order.id);
      const dto: OrderUpdate = orderUpdateFrom(details);
      if (key === 'productId') dto.productId = idOrNull(value);
      else if (key === 'contactName' || key === 'contactPhone') dto[key] = String(value ?? '').trim(); // '' clears
      else (dto as unknown as Record<string, unknown>)[key] = value;
      return ordersApi.update(order.id, dto);
    },
    { invalidate: [keys.orders, ['plans']], success: 'Збережено' },
  );
  const remove = useDelete(ordersApi.remove, { invalidate: [keys.orders], what: 'замовлення' });

  // Five columns: what was ordered, who ordered it, where it is, when it moved, how it went back.
  // Status and the outgoing waybill change most often, so they are edited in place; the rest in the form.
  const columns: Column<Order>[] = [
    {
      key: 'trackingNumberIn',
      label: 'Замовлення',
      hideOnMobile: true, // the waybill is the card title, the product has its own row there
      render: (o) => (
        <Stack gap={2} maw={300} align="flex-start">
          <Group gap={2} wrap="nowrap">
            <OrderLink order={o} onOpen={setEditing} />
            <TrackLink ttn={o.trackingNumberIn} />
          </Group>
          <OrderWhat order={o} />
        </Stack>
      ),
    },
    {
      key: 'product',
      label: 'Продукт',
      hideOnDesktop: true,
      value: (o) => `${o.productName ?? ''} ${o.description ?? ''}`,
      render: (o) => <OrderWhat order={o} />,
    },
    {
      key: 'clientName',
      label: 'Клієнт',
      render: (o) =>
        o.clientName || o.clientPhone ? (
          <Stack gap={0}>
            <Anchor
              component="button"
              type="button"
              size="sm"
              c="var(--mantine-color-text)"
              title="Показати всі замовлення клієнта"
              onClick={() => showClient(o)}
              ta="left"
            >
              {o.clientName || o.clientPhone}
            </Anchor>
            {o.clientName && o.clientPhone && (
              <Text size="xs" c="dimmed">
                {o.clientPhone}
              </Text>
            )}
            {(o.contactName || o.contactPhone) && (
              <Text size="xs" c="dimmed">
                Контакт: {[o.contactName, o.contactPhone].filter(Boolean).join(', ')}
              </Text>
            )}
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            Не вказано
          </Text>
        ),
      value: (o) => `${o.clientName ?? ''} ${o.clientPhone ?? ''} ${o.contactName ?? ''} ${o.contactPhone ?? ''}`,
    },
    {
      key: 'status',
      label: 'Статус',
      editor: { type: 'select', options: STATUS_OPTIONS },
      render: (o) => <OrderStatusBadge status={o.status} active={o.activeOperationStatus} />,
    },
    {
      key: 'path',
      label: 'Шлях',
      value: (o) => o.shipmentDate,
      searchable: false,
      render: (o) => <OrderPath order={o} />,
    },
    {
      key: 'trackingNumberOut',
      label: 'ТТН вихідна',
      editor: { type: 'number', min: 0 },
      render: (o) =>
        o.trackingNumberOut ? (
          <Group gap={2} wrap="nowrap">
            <Text size="sm" ff="monospace">
              {o.trackingNumberOut}
            </Text>
            <TrackLink ttn={o.trackingNumberOut} />
          </Group>
        ) : (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ),
    },
    // Every other field of the order, one per column: off until switched on in the "Колонки" menu.
    { key: 'id', label: 'ID', hidden: true, hideOnMobile: true, render: (o) => mono(o.id) },
    {
      key: 'ttnIn',
      label: 'ТТН вхідна',
      hidden: true,
      hideOnMobile: true,
      value: (o) => o.trackingNumberIn,
      render: (o) => (
        <Group gap={2} wrap="nowrap">
          {mono(o.trackingNumberIn)}
          <TrackLink ttn={o.trackingNumberIn} />
        </Group>
      ),
    },
    {
      key: 'productId',
      label: 'Продукт',
      hidden: true,
      hideOnMobile: true,
      value: (o) => o.productId,
      sortable: false,
      editor: { type: 'select', options: productOptions, clearable: true },
      render: (o) => o.productName ?? dash,
    },
    { key: 'quantity', label: 'Кількість', align: 'right', hidden: true, hideOnMobile: true, editor: { type: 'number', min: 1 } },
    {
      key: 'description',
      label: 'Коментар',
      hidden: true,
      hideOnMobile: true,
      editor: { type: 'textarea' },
      render: (o) => (o.description ? <OrderComment text={o.description} /> : dash),
    },
    { key: 'clientOnly', label: "Ім'я клієнта", hidden: true, hideOnMobile: true, value: (o) => o.clientName },
    { key: 'clientPhone', label: 'Телефон клієнта', hidden: true, hideOnMobile: true },
    {
      key: 'clientType',
      label: 'Тип клієнта',
      hidden: true,
      hideOnMobile: true,
      value: (o) => (o.clientType ? CLIENT_TYPE_LABELS[o.clientType] : null),
      render: (o) => (o.clientType ? CLIENT_TYPE_LABELS[o.clientType] : dash),
    },
    { key: 'contactName', label: 'Контактна особа', hidden: true, hideOnMobile: true, editor: { type: 'text' } },
    { key: 'contactPhone', label: 'Телефон контактної особи', hidden: true, hideOnMobile: true, editor: { type: 'text' } },
    {
      key: 'activeOperationStatus',
      label: 'Зараз виконується',
      hidden: true,
      hideOnMobile: true,
      render: (o) => (o.activeOperationStatus ? workLabel(o.activeOperationStatus) : dash),
    },
    ...DATE_COLUMNS.map(
      ([key, label]): Column<Order> => ({
        key,
        label,
        hidden: true,
        hideOnMobile: true,
        searchable: false,
        editor: { type: 'date', clearable: key !== 'shipmentDate' && key !== 'receivedDate' },
        render: (o) => (o[key] ? formatDate(o[key]) : dash),
      }),
    ),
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
      <OrderTiles orders={orders.data ?? []} value={group} onChange={showGroup} />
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
        tableId="orders"
        cardTitle={(o) => <OrderLink order={o} onOpen={setEditing} />}
        initialSort={{ key: 'trackingNumberIn', direction: 'desc' }}
        searchPlaceholder="ТТН, клієнт, телефон, продукт"
        toolbar={
          <>
            {client && (
              <Button
                variant="light"
                rightSection={<CloseButton size="xs" component="span" aria-label="Усі клієнти" />}
                onClick={() => setClient(null)}
              >
                {client.name || orders.data?.find((o) => o.clientPhone === client.phone)?.clientName || client.phone}
              </Button>
            )}
            <PeriodFilter value={period} onChange={setPeriod} />
          </>
        }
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
        <OrderEditForm
          order={editing}
          products={productOptions}
          onClose={() => setEditing(null)}
          onDelete={async () => {
            if (await remove(editing.id, `№${editing.trackingNumberIn ?? editing.id}`)) setEditing(null);
          }}
        />
      )}
    </>
  );
}

/** The order number; a click opens the order's window, as in the old program. */
function OrderLink({ order, onOpen }: { order: Order; onOpen: (order: Order) => void }) {
  return (
    <Anchor component="button" type="button" size="sm" fw={700} ff="monospace" onClick={() => onOpen(order)}>
      №{order.trackingNumberIn ?? order.id}
    </Anchor>
  );
}

/** Boxes of the order and the work done on each: what, who, and whether it is finished. */
function OrderBoxes({ orderId }: { orderId: number }) {
  const plans = useQuery({
    queryKey: keys.plans('order', orderId),
    queryFn: () => plansApi.list({ orderRequestIds: [orderId] }),
    staleTime: 0,
  });

  const boxes = useMemo(() => {
    const groups = new Map<number, DatePlan[]>();
    const sorted = [...(plans.data ?? [])].sort(
      (a, b) => a.planDate.localeCompare(b.planDate) || a.id - b.id,
    );
    for (const plan of sorted) {
      const box = plan.boxId ?? plan.id;
      groups.set(box, [...(groups.get(box) ?? []), plan]);
    }
    return [...groups.entries()];
  }, [plans.data]);

  return (
    <Stack gap="xs">
      <Divider label="Коробки та операції" labelPosition="left" />
      {plans.isLoading ? (
        <Group justify="center" py="xs">
          <Loader size="sm" />
        </Group>
      ) : plans.error ? (
        <Text size="sm" c="red">
          {(plans.error as Error).message}
        </Text>
      ) : boxes.length === 0 ? (
        <Text size="sm" c="dimmed">
          Завдань по цьому замовленню ще не було
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: boxes.length > 1 ? 2 : 1 }} spacing="xs">
          {boxes.map(([box, items]) => (
            <Card key={box} withBorder radius="md" padding="sm">
              <Text size="sm" fw={600} mb={6}>
                Коробка {box}
              </Text>
              <Stack gap={6}>
                {items.map((plan) => (
                  <Group key={plan.id} gap="xs" wrap="nowrap" justify="space-between">
                    <Group gap="xs" wrap="nowrap" miw={0}>
                      <Badge
                        variant="light"
                        radius="sm"
                        tt="none"
                        w={104}
                        color={WORK_COLORS[plan.status ?? ''] ?? 'gray'}
                        style={{ flex: 'none' }}
                      >
                        {workLabel(plan.status)}
                      </Badge>
                      <Text size="sm" truncate c={plan.startedBy ? undefined : 'dimmed'}>
                        {plan.startedBy ?? 'Не виконувалась'}
                      </Text>
                    </Group>
                    <PlanState plan={plan} />
                  </Group>
                ))}
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function PlanState({ plan }: { plan: DatePlan }) {
  const amount = plan.actualQuantity ?? plan.quantity;
  const [label, color] = plan.completed
    ? [`Готово ${formatAs(plan.completedAt, 'DD.MM HH:mm', '')}`.trim(), 'teal']
    : plan.started
      ? ['В роботі', 'slate']
      : ['Очікує', 'dimmed'];
  return (
    <Text size="xs" c={color} style={{ flex: 'none', whiteSpace: 'nowrap' }}>
      {label}
      {amount != null && (
        <Text span c="dimmed">
          {' '}
          · {amount} шт
        </Text>
      )}
    </Text>
  );
}

/** Product × quantity, and the note under it. */
function OrderWhat({ order }: { order: Order }) {
  return (
    <>
      <Text size="sm">
        {order.productName ?? (
          <Text span c="dimmed">
            Продукт не вказано
          </Text>
        )}
        {order.quantity != null && (
          <Text span c="dimmed">
            {' '}
            × {order.quantity}
          </Text>
        )}
      </Text>
      {order.description && <OrderComment text={order.description} />}
    </>
  );
}

/** The order's comment: bold and in the text colour, so it is not missed among the dimmed details. */
function OrderComment({ text }: { text: string }) {
  return (
    <Group gap={4} wrap="nowrap" align="flex-start" maw={300}>
      <IconMessage2 size={14} style={{ flex: 'none', marginTop: 3 }} color="var(--mantine-color-orange-6)" />
      <Text size="sm" fw={700} lineClamp={2} title={text} style={{ whiteSpace: 'pre-line' }}>
        {text}
      </Text>
    </Group>
  );
}

const PATH_STEPS = [
  { key: 'shipmentDate', label: 'Відправлено нам' },
  { key: 'receivedDate', label: 'Отримано' },
  { key: 'returnShipmentDate', label: 'Відправлено клієнту' },
] as const;

/** The three dates on one line: sent to us → received → sent back. The year shows only when it is not this one. */
function OrderPath({ order }: { order: Order }) {
  const thisYear = dayjs().year();
  return (
    <Group gap={6} wrap="nowrap">
      {PATH_STEPS.map((step, index) => {
        const value = order[step.key];
        const date = parseDate(value);
        return (
          <Group key={step.key} gap={6} wrap="nowrap">
            {index > 0 && (
              <Text size="xs" c="dimmed">
                →
              </Text>
            )}
            <Tooltip label={`${step.label}: ${date ? formatDate(value) : 'ще ні'}`} withArrow>
              <Text size="sm" c={date ? undefined : 'dimmed'} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {date ? date.format(date.year() === thisYear ? 'DD.MM' : 'DD.MM.YY') : '—'}
              </Text>
            </Tooltip>
          </Group>
        );
      })}
    </Group>
  );
}

type Options = { value: string; label: string }[];

function ClientFields({ form }: { form: { getInputProps: (path: string) => object; setFieldValue: (path: string, value: string) => void; values: { clientPhone: string; clientType: string } } }) {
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
      if (client.clientType) form.setFieldValue('clientType', client.clientType);
    }
  };

  return (
    <>
      <Divider label="Клієнт" labelPosition="left" />
      <SegmentedControl data={CLIENT_TYPE_OPTIONS} {...form.getInputProps('clientType')} />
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
      <Divider label="Контактна особа" labelPosition="left" />
      <Text size="xs" c="dimmed" mt={-8}>
        Якщо посилку відправляє або забирає не сам замовник.
      </Text>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <TextInput label="Ім'я" {...form.getInputProps('contactName')} />
        <TextInput label="Телефон" inputMode="tel" placeholder="380…" {...form.getInputProps('contactPhone')} />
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
      clientType: 'PERSON' as string,
      contactName: '',
      contactPhone: '',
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
              clientType: v.clientType as ClientType,
              contactName: v.contactName.trim() || null,
              contactPhone: v.contactPhone.replace(/[\s()-]/g, '') || null,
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
          <Textarea label="Коментар" autosize minRows={2} styles={COMMENT_STYLES} {...form.getInputProps('description')} />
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

function OrderEditForm({
  order,
  products,
  onClose,
  onDelete,
}: {
  order: Order;
  products: Options;
  onClose: () => void;
  onDelete: () => void;
}) {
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
        <Stack>
          <OrderBoxes orderId={order.id} />
          <OrderEditFields
            initial={orderUpdateFrom(details.data)}
            order={order}
            products={products}
            onClose={onClose}
            onDelete={onDelete}
          />
        </Stack>
      )}
    </Modal>
  );
}

const dateOrNull = (value: string | null) => toDateValue(value);

function OrderEditFields({
  initial,
  order,
  products,
  onClose,
  onDelete,
}: {
  initial: OrderUpdate;
  order: Order;
  products: Options;
  onClose: () => void;
  onDelete: () => void;
}) {
  const ttn = order.trackingNumberIn ?? order.trackingNumberOut;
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
      clientType: (initial.clientType ?? 'PERSON') as string,
      contactName: initial.contactName ?? '',
      contactPhone: initial.contactPhone ?? '',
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
            clientType: v.clientType as ClientType,
            contactName: v.contactName.trim(),
            contactPhone: v.contactPhone.replace(/[\s()-]/g, ''),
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
            rightSection={<TrackLink ttn={form.values.trackingNumberOut || null} />}
            {...form.getInputProps('trackingNumberOut')}
          />
          <TextInput label="Адреса доставки" {...form.getInputProps('addressToDelivery')} />
        </SimpleGrid>
        <Textarea label="Коментар" autosize minRows={2} styles={COMMENT_STYLES} {...form.getInputProps('description')} />

        <ClientFields form={form as never} />

        <Group justify="space-between" mt="sm" gap="xs">
          <Group gap="xs">
            {ttn && (
              <Button
                variant="subtle"
                leftSection={<IconHistory size={16} />}
                component={Link}
                to={`/board-history?ttn=${ttn}`}
              >
                Історія плат
              </Button>
            )}
            <Button variant="subtle" color="red" leftSection={<IconTrash size={16} />} onClick={onDelete}>
              Видалити
            </Button>
          </Group>
          <Group gap="xs">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}
