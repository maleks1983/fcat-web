import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Grid,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconGripVertical, IconPlayerPlay, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys, operationsApi, ordersApi, productionTasksApi, productsApi } from '../api/endpoints';
import type { Operation } from '../api/types';
import { toIsoDate } from '../lib/format';
import { ROLE_LABELS } from '../lib/labels';
import { useAction } from '../lib/mutations';
import { ProductFirmwarePanel } from './ProductFirmwarePanel';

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
  const [partSize, setPartSize] = useState<number | ''>('');
  const [comment, setComment] = useState('');
  const [chosen, setChosen] = useState<Operation[]>([]);
  const [dragged, setDragged] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const order = (orders.data ?? []).find((o) => String(o.id) === orderId);
  const product = (products.data ?? []).find((p) => String(p.id) === productId);
  // A step of a group (e.g. «Паспорт» in «Збирання») is chosen under its group, not on its own.
  const stepsOf = (op: Operation) => (allOperations.data ?? []).filter((step) => step.parentId === op.id);
  const [skippedSteps, setSkippedSteps] = useState<number[]>([]);
  const available = (product?.operations ?? []).filter(
    (op) => op.parentId == null && !chosen.some((c) => c.id === op.id),
  );
  // Any other operation from «Довідники → Операції» can be added too.
  const extraOptions = (allOperations.data ?? [])
    .filter(
      (op) =>
        op.parentId == null &&
        !chosen.some((c) => c.id === op.id) &&
        !(product?.operations ?? []).some((p) => p.id === op.id),
    )
    .map((op) => ({ value: String(op.id), label: op.name }));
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
    setChosen([]);
  };

  const move = (from: number, to: number) =>
    setChosen((list) => {
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  const submit = async () => {
    const found: Record<string, string> = {};
    if (!startDate) found.startDate = 'Вкажіть дату початку';
    if (rework && !orderId) found.orderId = 'Оберіть посилку';
    else if (rework && !productId) found.orderId = 'У посилки не вказано продукт';
    else if (!productId) found.productId = 'Оберіть продукт';
    if (rework && chosen.length === 0) found.operations = 'Оберіть хоча б одну операцію';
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
        partSize: partSize === '' ? null : Number(partSize),
        operationIds: chosen.map((op) => op.id),
        stepIds: chosen.flatMap((op) =>
          stepsOf(op)
            .filter((step) => !skippedSteps.includes(step.id))
            .map((step) => step.id),
        ),
        comment: comment.trim() || null,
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
      title={rework ? 'Нове завдання переробки' : 'Нове завдання продакшну'}
      size={product ? 1100 : 'lg'}
    >
      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: product ? 7 : 12 }}>
          <Stack>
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
                  Натискайте операції в тому порядку, в якому їх виконують. Порядок можна змінити перетягуванням.
                </Text>
                {product.operations.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    У цього продукту немає своїх операцій: додайте потрібні з довідника нижче.
                  </Text>
                ) : (
                  <Group gap={6}>
                    {available.map((op) => (
                      <Badge
                        key={op.id}
                        variant="light"
                        color="gray"
                        tt="none"
                        size="lg"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setChosen((list) => [...list, op])}
                      >
                        + {op.name}
                      </Badge>
                    ))}
                  </Group>
                )}
                <Select
                  placeholder="Додати іншу операцію з довідника"
                  searchable
                  data={extraOptions}
                  value={null}
                  onChange={(value) => {
                    const op = (allOperations.data ?? []).find((o) => String(o.id) === value);
                    if (op) setChosen((list) => [...list, op]);
                  }}
                  nothingFoundMessage="Операцію не знайдено"
                />
                {chosen.length > 0 && (
                  <Stack gap={4}>
                    {chosen.map((op, index) => (
                      <Paper
                        key={op.id}
                        withBorder
                        radius="md"
                        px="xs"
                        py={4}
                        draggable
                        onDragStart={() => setDragged(index)}
                        onDragOver={(event) => {
                          event.preventDefault();
                          if (dragged !== null && dragged !== index) {
                            move(dragged, index);
                            setDragged(index);
                          }
                        }}
                        onDragEnd={() => setDragged(null)}
                        style={{ cursor: 'grab', opacity: dragged === index ? 0.5 : 1 }}
                      >
                        <Group justify="space-between" wrap="nowrap">
                          <Group gap="xs" wrap="nowrap">
                            <IconGripVertical size={16} color="var(--mantine-color-dimmed)" />
                            <Text size="sm" fw={600} w={20}>
                              {index + 1}.
                            </Text>
                            <Text size="sm">{op.name}</Text>
                            <Text size="xs" c="dimmed">
                              {ROLE_LABELS[op.workerRole ?? 'OPERATOR']}
                            </Text>
                          </Group>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            aria-label="Прибрати операцію"
                            onClick={() => setChosen((list) => list.filter((c) => c.id !== op.id))}
                          >
                            <IconX size={14} />
                          </ActionIcon>
                        </Group>
                        {stepsOf(op).length > 0 && (
                          <Group gap="md" pl={52} pb={4} pt={2}>
                            {stepsOf(op).map((step) => (
                              <Checkbox
                                key={step.id}
                                size="xs"
                                label={step.name}
                                checked={!skippedSteps.includes(step.id)}
                                onChange={(event) => {
                                  const on = event.currentTarget.checked;
                                  setSkippedSteps((list) =>
                                    on ? list.filter((id) => id !== step.id) : [...list, step.id],
                                  );
                                }}
                              />
                            ))}
                          </Group>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                )}
                {errors.operations && (
                  <Text size="xs" c="red">
                    {errors.operations}
                  </Text>
                )}
              </Stack>
            )}

            <NumberInput
              label="Розділити на частини по"
              description="Остача стає останньою частиною. Порожнє поле: одна частина."
              min={1}
              suffix=" шт"
              value={partSize}
              onChange={(value) => setPartSize(value === '' ? '' : Number(value))}
              error={errors.partSize}
            />
            {parts.length > 0 && (
              <Text size="sm" c="dimmed">
                {parts.length === 1 ? '1 частина' : `${parts.length} частин`}: {parts.join(', ')} шт
              </Text>
            )}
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
