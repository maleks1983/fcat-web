import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, Modal, NumberInput, Select, SimpleGrid, Stack, Textarea } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import dayjs from 'dayjs';
import { keys, ordersApi, plansApi, productsApi } from '../api/endpoints';
import type { DatePlan, DatePlanSave } from '../api/types';
import { toIsoDate } from '../lib/format';
import { useAction } from '../lib/mutations';

/**
 * Which tasks the form makes: production of new boards (a product, no order), rework of a
 * client's order (the order sets the product), or either (the admin table).
 */
export type PlanKind = 'production' | 'customization' | 'any';

const idOrNull = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));

/** Orders that still have rework to plan, as the backend accepts them for a task. */
const PLANNABLE_ORDER = new Set(['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY']);

/** Create or edit a day task. A null plan creates a new one on defaultDate. */
export function PlanForm({
  plan,
  defaultDate,
  kind = 'any',
  onClose,
}: {
  plan: DatePlan | null;
  defaultDate: string;
  kind?: PlanKind;
  onClose: () => void;
}) {
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list, enabled: kind !== 'customization' });
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list, enabled: kind !== 'production' });

  const productOptions = useMemo(
    () => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [products.data],
  );
  const orderOptions = useMemo(
    () =>
      (orders.data ?? [])
        .filter((o) => (o.status && PLANNABLE_ORDER.has(o.status)) || o.id === plan?.orderRequestId)
        .map((o) => ({
          value: String(o.id),
          label: `№${o.trackingNumberIn ?? o.id} · ${o.productName ?? ''} · ${o.quantity ?? 0} шт`,
        })),
    [orders.data, plan?.orderRequestId],
  );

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
      // A rework task takes its product from the order; any other task needs one.
      productId: (value, values) => (value || values.orderRequestId ? null : 'Оберіть продукт'),
      orderRequestId: (value) => (kind === 'customization' && !value ? 'Оберіть замовлення' : null),
      quantity: (value) => (Number(value) > 0 ? null : 'Кількість має бути більше 0'),
    },
  });

  const showProduct = kind === 'production' || (kind === 'any' && !form.values.orderRequestId);
  const showOrder = kind !== 'production';

  return (
    <Modal opened onClose={onClose} title={plan ? 'Редагування завдання' : 'Нове завдання'} size="lg">
      <form
        onSubmit={form.onSubmit(async (v) => {
          try {
            await save.run({
              planDate: toIsoDate(v.planDate)!,
              productId: v.orderRequestId ? null : idOrNull(v.productId),
              orderRequestId: kind === 'production' ? null : idOrNull(v.orderRequestId),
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
          {showOrder && (
            <Select
              label="Замовлення"
              description={kind === 'any' ? 'Для переробки плат клієнта' : 'Продукт береться із замовлення'}
              withAsterisk={kind === 'customization'}
              data={orderOptions}
              searchable
              clearable={kind === 'any'}
              nothingFoundMessage="Немає замовлень, що чекають переробки"
              {...form.getInputProps('orderRequestId')}
            />
          )}
          {showProduct && (
            <Select
              label="Продукт"
              withAsterisk
              data={productOptions}
              searchable
              {...form.getInputProps('productId')}
            />
          )}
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
