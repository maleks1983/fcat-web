import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, Modal, NumberInput, Select, SimpleGrid, Stack, Text, Textarea } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import dayjs from 'dayjs';
import { adminApi, keys, operationsApi, productionTasksApi, productsApi } from '../api/endpoints';
import type { Priority, ProductionTask } from '../api/types';
import { toDateValue, toIsoDate } from '../lib/format';
import { DeadlineFields } from './Deadline';
import { chosenStepIds, type ChainOperation } from '../lib/operationChain';
import { OperationChainEditor } from './OperationChainEditor';
import { ChangeHistory } from './ChangeHistory';
import { useAction } from '../lib/mutations';

/**
 * Edits a started production task. The comment is copied to every unfinished box, so workers
 * see it on each one; the quantity can only grow (new boxes). Operations can be added, removed
 * and reordered, except those boxes already went through; the product stays.
 */
export function ProductionTaskEditForm({ task, onClose }: { task: ProductionTask; onClose: () => void }) {
  const rework = task.orderRequestId != null;
  const clients = useQuery({ queryKey: ['clients', 'admin'], queryFn: adminApi.clients, staleTime: 60_000, enabled: !rework });
  const [startDate, setStartDate] = useState<Date | null>(dayjs(task.startDate).toDate());
  const [clientId, setClientId] = useState<string | null>(task.clientId != null ? String(task.clientId) : null);
  const [quantity, setQuantity] = useState<number | ''>(task.quantity);
  const [comment, setComment] = useState(task.comment ?? '');
  const [dueDate, setDueDate] = useState<Date | null>(toDateValue(task.dueDate));
  const [priority, setPriority] = useState<Priority>(task.priority ?? 'NORMAL');
  const allOperations = useQuery({ queryKey: [...keys.operations, 'active'], queryFn: () => operationsApi.list(true) });
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const [chosen, setChosen] = useState<ChainOperation[]>(task.operations);
  // Steps of the task's groups it did not choose start unticked; once the admin ticks, theirs wins.
  const [touchedSteps, setSkippedSteps] = useState<number[] | null>(null);
  const skippedSteps =
    touchedSteps ??
    (allOperations.data ?? [])
      .filter(
        (step) =>
          step.parentId != null &&
          task.operations.some((op) => op.id === step.parentId) &&
          !(task.steps ?? []).some((chosenStep) => chosenStep.id === step.id),
      )
      .map((step) => step.id);
  const product = (products.data ?? []).find((p) => p.id === task.productId);
  const locked = task.lockedOperationIds ?? [];

  const clientOptions = useMemo(
    () =>
      (clients.data ?? []).map((c) => ({
        value: String(c.id),
        label: [c.lastName, c.firstName].filter(Boolean).join(' ') + (c.phone ? ` · ${c.phone}` : ''),
      })),
    [clients.data],
  );
  const save = useAction(
    () =>
      productionTasksApi.update(task.id, {
        startDate: toIsoDate(startDate)!,
        productId: task.productId,
        orderRequestId: task.orderRequestId ?? null,
        clientId: clientId ? Number(clientId) : null,
        quantity: Number(quantity) || task.quantity,
        partSize: task.partSize,
        operationIds: chosen.map((op) => op.id),
        stepIds: chosenStepIds(chosen, allOperations.data ?? [], skippedSteps),
        comment: comment.trim() || null,
        dueDate: toIsoDate(dueDate),
        priority,
      }),
    { invalidate: [['plans'], ['production-tasks'], keys.orders], success: 'Завдання збережено' },
  );
  // A task by quantity may also shrink: it is done once the reports reach the new quantity.
  const byQuantity = Boolean(task.byQuantity);
  const tooFew = !byQuantity && Number(quantity) < task.quantity;
  const lostLocked = locked.some((id) => !chosen.some((op) => op.id === id));

  return (
    <Modal
      opened
      onClose={onClose}
      title={rework ? `Посилка №${task.trackingNumberIn ?? task.orderRequestId}` : `Завдання №${task.id}`}
      size="lg"
      radius="lg"
    >
      <Stack>
        <Text size="sm" c="dimmed">
          {task.productName}
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <DateInput
            label="Дата початку"
            valueFormat="DD.MM.YYYY"
            value={startDate}
            onChange={(value) => setStartDate(value ? dayjs(value).toDate() : null)}
            description="Не взяті коробки переїдуть на нову дату"
          />
          <NumberInput
            label="Кількість"
            min={byQuantity ? 1 : task.quantity}
            allowDecimal={false}
            disabled={rework}
            value={quantity}
            onChange={(value) => setQuantity(typeof value === 'number' ? value : '')}
            description={
              rework
                ? 'Як у посилці'
                : byQuantity
                  ? `Зроблено ${task.doneQuantity ?? 0} шт; якщо вказати не більше, завдання закриється`
                  : 'Можна лише збільшити: додадуться нові коробки'
            }
            error={tooFew ? `Не менше ${task.quantity}` : undefined}
          />
        </SimpleGrid>
        {!rework && (
          <Select
            label="Замовник"
            searchable
            clearable
            data={clientOptions}
            value={clientId}
            onChange={setClientId}
            nothingFoundMessage="Клієнта не знайдено"
          />
        )}
        <Stack gap={6}>
          <Text size="sm" fw={500}>
            Операції
          </Text>
          {byQuantity ? (
            <Text size="xs" c="dimmed">
              Операції рахуються окремо. Нова операція відкриється на всю кількість; прибрати можна ту, яку ще ніхто не
              розпочинав (із замком лишаються).
            </Text>
          ) : (
          <Text size="xs" c="dimmed">
            Можна додати, прибрати чи переставити операції. Ті, що коробки вже пройшли чи проходять (із замком), лишаються в тому ж
            порядку. Коробки, які вже пройшли місце нової операції, її пропустять.
          </Text>
          )}
          <OperationChainEditor
            chosen={chosen}
            onChange={setChosen}
            suggestions={product?.operations ?? []}
            allOperations={allOperations.data ?? []}
            skippedSteps={skippedSteps}
            onSkippedStepsChange={setSkippedSteps}
            locked={locked}
          />
        </Stack>
        <DeadlineFields dueDate={dueDate} onDueDateChange={setDueDate} priority={priority} onPriorityChange={setPriority} />
        <Textarea
          label="Коментар"
          description={byQuantity ? 'Бачать усі, хто працює над завданням' : 'Показується в усіх незавершених коробках цього завдання'}
          autosize
          minRows={2}
          value={comment}
          onChange={(event) => setComment(event.currentTarget.value)}
        />
        <ChangeHistory entity="production-tasks" entityId={task.id} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            disabled={!startDate || tooFew || chosen.length === 0 || lostLocked}
            loading={save.pending}
            onClick={() =>
              save
                .run(undefined)
                .then(onClose)
                .catch(() => undefined)
            }
          >
            Зберегти
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
