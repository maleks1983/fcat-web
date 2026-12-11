import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Grid,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconPlayerPlay } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys, operationsApi, ordersApi, productionTasksApi, productsApi } from '../api/endpoints';
import { toDateValue, toIsoDate } from '../lib/format';
import { DeadlineFields } from './Deadline';
import type { Priority } from '../api/types';
import { useAction } from '../lib/mutations';
import { ProductFirmwarePanel } from './ProductFirmwarePanel';
import { chosenStepIds, type ChainOperation } from '../lib/operationChain';
import { OperationChainEditor } from './OperationChainEditor';

/** Parcel stages a rework task can start from (as the backend allows). */
const REWORK_STAGES = new Set(['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY']);

/** Parts of a quantity: full parts of partSize, the remainder last (same rule as the backend). */
function splitQuantity(quantity: number, partSize: number | null): number[] {
  if (!quantity || quantity < 1) return [];
  if (!partSize || partSize >= quantity) return [quantity];
  const parts: number[] = [];
  for (let left = quantity; left > 0; left -= partSize) parts.push(Math.min(partSize, left));
  return parts;
}

/**
 * The admin starts a production task: start date, product, quantity, customer, the product's
 * operations in the chosen order (click to add, drag to reorder) and the part size. With rework
 * it is a task for a client's parcel: product, customer and quantity come from the parcel.
 */
export function ProductionTaskForm({
  defaultDate,
  rework = false,
  onClose,
}: {
  defaultDate: string;
  rework?: boolean;
  onClose: () => void;
}) {
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list, enabled: rework });
  const allOperations = useQuery({ queryKey: [...keys.operations, 'active'], queryFn: () => operationsApi.list(true) });
  const clients = useQuery({ queryKey: ['clients', 'admin'], queryFn: adminApi.clients, staleTime: 60_000 });

  const [startDate, setStartDate] = useState<Date | null>(dayjs(defaultDate).toDate());
  const [productId, setProductId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | ''>('');
  // By boxes (split into parts that go through the operations) or by quantity (one operation,
  // several workers at once, each reporting what they made).
  const [byQuantity, setByQuantity] = useState(false);
  const [partSize, setPartSize] = useState<number | ''>('');
  const [comment, setComment] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [chosen, setChosen] = useState<ChainOperation[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const order = (orders.data ?? []).find((o) => String(o.id) === orderId);
  const product = (products.data ?? []).find((p) => String(p.id) === productId);
  const [skippedSteps, setSkippedSteps] = useState<number[]>([]);
  const parts = splitQuantity(Number(quantity) || 0, partSize === '' ? null : Number(partSize));

  const productOptions = useMemo(
    () => (products.data ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [products.data],
  );
  const orderOptions = useMemo(
    () =>
      (orders.data ?? [])
        .filter((o) => REWORK_STAGES.has(o.status))
        .map((o) => ({
          value: String(o.id),
          label: `№${o.trackingNumberIn ?? o.id} · ${o.productName ?? 'без продукту'} · ${o.quantity ?? 0} шт${o.clientName ? ` · ${o.clientName}` : ''}`,
        })),
    [orders.data],
  );
  const clientOptions = useMemo(
    () =>
      (clients.data ?? []).map((c) => ({
        value: String(c.id),
        label: [c.lastName, c.firstName].filter(Boolean).join(' ') + (c.phone ? ` · ${c.phone}` : ''),
      })),
    [clients.data],
  );

  const start = useAction(productionTasksApi.create, { invalidate: [['plans'], ['production-tasks']], success: 'Завдання створено' });

  const chooseProduct = (value: string | null) => {
    setProductId(value);
    setChosen([]);
  };

  const chooseOrder = (value: string | null) => {
    setOrderId(value);
    const picked = (orders.data ?? []).find((o) => String(o.id) === value);
    setProductId(picked?.productId != null ? String(picked.productId) : null);
    setQuantity(picked?.quantity ?? '');
    // The parcel's deadline and priority, unless the admin changes them for the task.
    setDueDate(toDateValue(picked?.dueDate));
    setPriority(picked?.priority ?? 'NORMAL');
    setChosen([]);
  };

  const submit = async () => {
    const found: Record<string, string> = {};
    if (!startDate) found.startDate = 'Вкажіть дату початку';
    if (rework && !orderId) found.orderId = 'Оберіть посилку';
    else if (rework && !productId) found.orderId = 'У посилки не вказано продукт';
    else if (!productId) found.productId = 'Оберіть продукт';
    if (rework && chosen.length === 0) found.operations = 'Оберіть хоча б одну операцію';
    if (byQuantity && chosen.length === 0) found.operations = 'Оберіть хоча б одну операцію';
    if (!(Number(quantity) > 0)) found.quantity = 'Кількість має бути більше 0';
    if (partSize !== '' && !(Number(partSize) > 0)) found.partSize = 'Має бути більше 0';
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      await start.run({
        startDate: toIsoDate(startDate)!,
        productId: Number(productId),
        orderRequestId: rework ? Number(orderId) : null,
        clientId: rework ? null : clientId ? Number(clientId) : null,
        quantity: Number(quantity),
        partSize: byQuantity || partSize === '' ? null : Number(partSize),
        byQuantity,
        operationIds: chosen.map((op) => op.id),
        stepIds: chosenStepIds(chosen, allOperations.data ?? [], skippedSteps),
        comment: comment.trim() || null,
        dueDate: toIsoDate(dueDate),
        priority,
      });
      onClose();
    } catch {
      /* shown */
    }
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={rework ? 'Нове завдання переробки' : 'Нове завдання основного виробництва'}
      size={product ? 1100 : 'lg'}
    >
      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: product ? 7 : 12 }}>
          <Stack>
            {!rework && (
              <Stack gap={4}>
                <SegmentedControl
                  value={byQuantity ? 'quantity' : 'boxes'}
                  onChange={(value) => setByQuantity(value === 'quantity')}
                  data={[
                    { value: 'boxes', label: 'По коробках' },
                    { value: 'quantity', label: 'На кількість' },
                  ]}
                />
                <Text size="xs" c="dimmed">
                  {byQuantity
                    ? 'Без коробок, серійників і прошивки: кожна операція рахується окремо по кількості. Працівник сам обирає операцію, розпочинає її й вказує, скільки зробив; працювати можуть кілька людей одночасно.'
                    : 'Кількість ділиться на коробки, кожна проходить обрані операції по черзі.'}
                </Text>
              </Stack>
            )}
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <DateInput
                label="Дата початку"
                withAsterisk
                valueFormat="DD.MM.YYYY"
                value={startDate}
                onChange={(value) => setStartDate(value ? dayjs(value).toDate() : null)}
                error={errors.startDate}
              />
              <NumberInput
                label="Кількість"
                withAsterisk
                min={1}
                value={quantity}
                onChange={(value) => setQuantity(value === '' ? '' : Number(value))}
                error={errors.quantity}
              />
            </SimpleGrid>
            {rework ? (
              <>
                <Select
                  label="Посилка"
                  description="Продукт, кількість і замовник беруться з посилки"
                  withAsterisk
                  searchable
                  data={orderOptions}
                  value={orderId}
                  onChange={chooseOrder}
                  error={errors.orderId}
                  nothingFoundMessage="Немає посилок, що чекають переробки"
                />
                {order && (
                  <Text size="sm">
                    <Text span c="dimmed">
                      Продукт:
                    </Text>{' '}
                    {order.productName ?? '—'} ·{' '}
                    <Text span c="dimmed">
                      Замовник:
                    </Text>{' '}
                    {order.clientName ?? '—'}
                  </Text>
                )}
              </>
            ) : (
              <>
                <Select
                  label="Продукт"
                  withAsterisk
                  searchable
                  data={productOptions}
                  value={productId}
                  onChange={chooseProduct}
                  error={errors.productId}
                />
                <Select
                  label="Замовник"
                  searchable
                  clearable
                  data={clientOptions}
                  value={clientId}
                  onChange={setClientId}
                  nothingFoundMessage="Клієнта не знайдено"
                />
              </>
            )}

            {product && (
              <Stack gap={6}>
                <Text size="sm" fw={500}>
                  Операції
                </Text>
                <Text size="xs" c="dimmed">
                  {byQuantity
                    ? 'Оберіть операції (наприклад, нарізка проводів, зачистка, лудіння): кожну зроблять на всю кількість, у будь-якому порядку.'
                    : 'Натискайте операції в тому порядку, в якому їх виконують. Порядок можна змінити перетягуванням.'}
                </Text>
                {product.operations.length === 0 && (
                  <Text size="sm" c="dimmed">
                    У цього продукту немає своїх операцій: додайте потрібні з довідника нижче.
                  </Text>
                )}
                <OperationChainEditor
                  chosen={chosen}
                  onChange={setChosen}
                  suggestions={product.operations}
                  allOperations={allOperations.data ?? []}
                  skippedSteps={skippedSteps}
                  onSkippedStepsChange={setSkippedSteps}
                />
                {errors.operations && (
                  <Text size="xs" c="red">
                    {errors.operations}
                  </Text>
                )}
              </Stack>
            )}

            {!byQuantity && (
            <NumberInput
              label="Розділити на частини по"
              description="Остача стає останньою частиною. Порожнє поле: одна частина."
              min={1}
              suffix=" шт"
              value={partSize}
              onChange={(value) => setPartSize(value === '' ? '' : Number(value))}
              error={errors.partSize}
            />
            )}
            {!byQuantity && parts.length > 0 && (
              <Text size="sm" c="dimmed">
                {parts.length === 1 ? '1 частина' : `${parts.length} частин`}: {parts.join(', ')} шт
              </Text>
            )}
            <DeadlineFields
              dueDate={dueDate}
              onDueDateChange={setDueDate}
              priority={priority}
              onPriorityChange={setPriority}
              dueDescription={rework ? 'Береться з посилки, можна змінити' : undefined}
            />
            <Textarea label="Коментар" autosize minRows={2} value={comment} onChange={(e) => setComment(e.currentTarget.value)} />
            <Group justify="flex-end" mt="sm">
              <Button variant="default" onClick={onClose}>
                Скасувати
              </Button>
              <Button leftSection={<IconPlayerPlay size={16} />} loading={start.pending} onClick={submit}>
                Почати
              </Button>
            </Group>
          </Stack>
        </Grid.Col>
        {product && (
          <Grid.Col span={{ base: 12, md: 5 }}>
            <ProductFirmwarePanel product={product} />
          </Grid.Col>
        )}
      </Grid>
    </Modal>
  );
}
