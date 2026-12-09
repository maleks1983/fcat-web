import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Tooltip,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { IconChevronLeft, IconChevronRight, IconPlus } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys, ordersApi, plansApi, productsApi } from '../../api/endpoints';
import { WORK_LABELS } from '../../lib/labels';
import type { DatePlan, DatePlanSave } from '../../api/types';
import { Comment } from '../../components/Comment';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions, WorkBadge } from '../../components/common';
import { formatDate, formatDateTime, toIsoDate, today } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';
import { DaySummary } from './DaySummary';

const toSave = (plan: DatePlan): DatePlanSave => ({
  planDate: plan.planDate,
  productId: plan.productId,
  orderRequestId: plan.orderRequestId,
  quantity: plan.quantity,
  comment: plan.comment,
});

/** Table columns saved through PATCH /api/admin/date-plans/{id}, and the field each one is there. */
const ADMIN_FIELDS: Record<string, string> = {
  status: 'operationStatus',
  state: 'state',
  assigneeId: 'assigneeId',
  startedAt: 'startedAt',
  completedAt: 'completedAt',
  actualQuantity: 'actualQuantity',
  boxId: 'boxId',
};

const OPERATION_OPTIONS = ['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY'].map(
  (value) => ({ value, label: WORK_LABELS[value] }),
);

const STATE_OPTIONS = [
  { value: 'WAITING', label: 'Очікує' },
  { value: 'IN_PROGRESS', label: 'В роботі' },
  { value: 'DONE', label: 'Виконано' },
];

const idOrNull = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));

function planState(plan: DatePlan) {
  if (plan.completed) return <Badge color="green" variant="light" tt="none">Виконано</Badge>;
  if (plan.started) return <Badge color="slate" variant="filled" tt="none">В роботі</Badge>;
  return <Badge color="gray" variant="light" tt="none">Очікує</Badge>;
}

export function PlansSection() {
  const [scope, setScope] = useState<'day' | 'all'>('day');
  const [date, setDate] = useState(today());
  const [editing, setEditing] = useState<DatePlan | 'new' | null>(null);

  const plans = useQuery({
    queryKey: keys.plans('admin', scope === 'day' ? date : 'all'),
    queryFn: () => plansApi.list(scope === 'day' ? { date } : {}),
  });
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list });

  const productOptions = useMemo(
    () => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [products.data],
  );
  const orderOptions = useMemo(
    () =>
      (orders.data ?? [])
        .filter((o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED')
        .map((o) => ({
          value: String(o.id),
          label: `№${o.trackingNumberIn ?? o.id} · ${o.productName ?? ''} · ${o.quantity ?? 0} шт`,
        })),
    [orders.data],
  );

  const update = useAction(
    ({ id, dto }: { id: number; dto: DatePlanSave }) => plansApi.update(id, dto),
    { invalidate: [['plans'], keys.orders], success: 'Збережено' },
  );
  const patch = useAction(
    ({ id, field, value }: { id: number; field: string; value: unknown }) => adminApi.patch('date-plans', id, field, value),
    { invalidate: [['plans'], keys.orders, ['journal']], success: 'Збережено' },
  );
  const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
  const peopleOptions = useMemo(
    () =>
      (people.data ?? []).map((person) => ({
        value: person.id,
        label: person.active ? person.name : `${person.name} (неактивний)`,
      })),
    [people.data],
  );
  const remove = useDelete(plansApi.remove, { invalidate: [['plans'], keys.orders], what: 'завдання' });

  const columns: Column<DatePlan>[] = [
    {
      key: 'planDate',
      label: 'Дата',
      editor: { type: 'date' },
      render: (p) => formatDate(p.planDate),
    },
    {
      key: 'status',
      label: 'Робота',
      render: (p) => <WorkBadge status={p.status} />,
      editor: { type: 'select', options: OPERATION_OPTIONS },
    },
    {
      key: 'productId',
      label: 'Продукт',
      value: (p) => (p.productId ? String(p.productId) : null),
      render: (p) => p.productName ?? '—',
      editor: { type: 'select', options: productOptions },
    },
    {
      key: 'orderRequestId',
      label: 'Замовлення',
      value: (p) => (p.orderRequestId ? String(p.orderRequestId) : null),
      render: (p) =>
        p.orderRequestId ? (
          <Group gap={6} wrap="nowrap">
            <Text size="sm">№{p.trackingNumberIn ?? p.orderRequestId}</Text>
            {p.rework && <Badge size="xs" color="orange" variant="light" tt="none">переробка</Badge>}
          </Group>
        ) : (
          <Text c="dimmed" span>—</Text>
        ),
      editor: { type: 'select', options: orderOptions, clearable: true },
    },
    { key: 'quantity', label: 'План', editor: { type: 'number', min: 1 }, align: 'right' },
    {
      key: 'actualQuantity',
      label: 'Факт',
      editor: { type: 'number', min: 0 },
      render: (p) => (p.actualQuantity == null ? <Text c="dimmed" span>—</Text> : String(p.actualQuantity)),
      align: 'right',
    },
    { key: 'boxId', label: 'Коробка', hideOnMobile: true, hidden: true, editor: { type: 'number', min: 1 } },
    {
      key: 'state',
      label: 'Стан',
      value: (p) => (p.completed ? 'DONE' : p.started ? 'IN_PROGRESS' : 'WAITING'),
      render: planState,
      searchable: false,
      editor: { type: 'select', options: STATE_OPTIONS },
    },
    {
      key: 'assigneeId',
      label: 'Виконавець',
      value: (p) => p.startedByUserId ?? null,
      render: (p) => (p.startedBy ? <Text size="sm">{p.startedBy}</Text> : <Text c="dimmed" span>—</Text>),
      editor: { type: 'select', options: peopleOptions, clearable: true },
    },
    {
      key: 'startedAt',
      label: 'Почато',
      render: (p) => (p.startedAt ? formatDateTime(p.startedAt) : <Text c="dimmed" span>—</Text>),
      editor: (p) => (p.startedByUserId ? { type: 'datetime', clearable: !p.completedAt } : null),
      searchable: false,
      hideOnMobile: true,
    },
    {
      key: 'completedAt',
      label: 'Завершено',
      render: (p) => (p.completedAt ? formatDateTime(p.completedAt) : <Text c="dimmed" span>—</Text>),
      editor: (p) => (p.startedAt ? { type: 'datetime', clearable: true } : null),
      searchable: false,
      hideOnMobile: true,
    },
    {
      key: 'comment',
      hidden: true,
      label: 'Коментар',
      editor: { type: 'textarea' },
      render: (p) =>
        p.comment ? (
          <Comment text={p.comment} maw={280} />
        ) : (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ),
      hideOnMobile: true,
    },
  ];

  const saveCell = (plan: DatePlan, key: string, value: unknown) => {
    // Fields the ordinary plan form does not have go through the admin correction endpoint.
    const adminField = ADMIN_FIELDS[key];
    if (adminField) return patch.run({ id: plan.id, field: adminField, value }).then(() => undefined);
    const dto = toSave(plan);
    if (key === 'productId' || key === 'orderRequestId') dto[key] = idOrNull(value);
    else (dto as unknown as Record<string, unknown>)[key] = value;
    return update.run({ id: plan.id, dto }).then(() => undefined);
  };

  const shiftDay = (offset: number) => setDate(dayjs(date).add(offset, 'day').format('YYYY-MM-DD'));

  return (
    <>
      <DaySummary />
      <DataTable
        rows={plans.data}
        loading={plans.isLoading}
        error={plans.error}
        columns={columns}
        rowKey={(p) => p.id}
        tableId="admin-plans"
        initialSort={{ key: 'planDate', direction: 'desc' }}
        searchPlaceholder="Продукт, замовлення, виконавець"
        onCellSave={saveCell}
        rowStyle={(p) => (p.completed ? { opacity: 0.6 } : undefined)}
        rowActions={(p) => (
          <RowActions onEdit={() => setEditing(p)} onDelete={() => remove(p.id, p.productName ?? undefined)} />
        )}
        toolbar={
          <>
            <SegmentedControl
              value={scope}
              onChange={(value) => setScope(value as 'day' | 'all')}
              data={[
                { value: 'day', label: 'За день' },
                { value: 'all', label: 'Усі' },
              ]}
            />
            {scope === 'day' && (
              <Group gap={4} wrap="nowrap">
                <Tooltip label="Попередній день">
                  <ActionIcon variant="default" size="lg" onClick={() => shiftDay(-1)} aria-label="Попередній день">
                    <IconChevronLeft size={16} />
                  </ActionIcon>
                </Tooltip>
                <DateInput
                  value={dayjs(date).toDate()}
                  onChange={(value) => value && setDate(dayjs(value).format('YYYY-MM-DD'))}
                  valueFormat="dd, DD MMM YYYY"
                  w={170}
                />
                <Tooltip label="Наступний день">
                  <ActionIcon variant="default" size="lg" onClick={() => shiftDay(1)} aria-label="Наступний день">
                    <IconChevronRight size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            )}
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Нове завдання
            </Button>
          </>
        }
      />
      {editing && (
        <PlanForm
          plan={editing === 'new' ? null : editing}
          defaultDate={date}
          products={productOptions}
          orders={orderOptions}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

type Options = { value: string; label: string }[];

function PlanForm({
  plan,
  defaultDate,
  products,
  orders,
  onClose,
}: {
  plan: DatePlan | null;
  defaultDate: string;
  products: Options;
  orders: Options;
  onClose: () => void;
}) {
  const save = useAction(
    (dto: DatePlanSave) => (plan ? plansApi.update(plan.id, dto) : plansApi.create(dto)),
    { invalidate: [['plans'], keys.orders], success: plan ? 'Завдання оновлено' : 'Завдання створено' },
  );

  const form = useForm({
    initialValues: {
      planDate: dayjs(plan?.planDate ?? defaultDate).toDate() as Date | null,
      productId: plan?.productId ? String(plan.productId) : (null as string | null),
      orderRequestId: plan?.orderRequestId ? String(plan.orderRequestId) : (null as string | null),
      quantity: (plan?.quantity ?? 1) as number | '',
      comment: plan?.comment ?? '',
    },
    validate: {
      planDate: (value) => (value ? null : 'Вкажіть дату'),
      productId: (value) => (value ? null : 'Оберіть продукт'),
      quantity: (value) => (Number(value) > 0 ? null : 'Кількість має бути більше 0'),
    },
  });

  return (
    <Modal opened onClose={onClose} title={plan ? 'Редагування завдання' : 'Нове завдання'} size="lg">
      <form
        onSubmit={form.onSubmit(async (v) => {
          try {
            await save.run({
              planDate: toIsoDate(v.planDate)!,
              productId: idOrNull(v.productId),
              orderRequestId: idOrNull(v.orderRequestId),
              quantity: Number(v.quantity),
              comment: v.comment || null,
            });
            onClose();
          } catch {
            /* shown */
          }
        })}
      >
        <Stack>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <DateInput label="Дата" withAsterisk valueFormat="DD.MM.YYYY" {...form.getInputProps('planDate')} />
            <NumberInput label="Кількість" withAsterisk min={1} {...form.getInputProps('quantity')} />
          </SimpleGrid>
          <Select label="Продукт" withAsterisk data={products} searchable {...form.getInputProps('productId')} />
          <Select
            label="Замовлення"
            description="Для переробки плат клієнта"
            data={orders}
            searchable
            clearable
            {...form.getInputProps('orderRequestId')}
          />
          <Textarea label="Коментар" autosize minRows={2} {...form.getInputProps('comment')} />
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
    </Modal>
  );
}
