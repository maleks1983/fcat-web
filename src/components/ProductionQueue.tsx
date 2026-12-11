import { useMemo, useState } from 'react';
import { Badge, Button, Group, Modal, NumberInput, Paper, Progress, Stack, Text } from '@mantine/core';
import { IconBookmark, IconPlayerPlay } from '@tabler/icons-react';
import { keys, plansApi } from '../api/endpoints';
import type { DatePlan, Priority } from '../api/types';
import { byUrgency } from '../lib/priority';
import { DueBadge, PriorityBadge } from './Deadline';
import { useAction } from '../lib/mutations';
import { TaskList } from './TaskList';

interface TaskGroup {
  taskId: number;
  productName: string | null;
  dueDate: string | null;
  priority: Priority | null;
  /** Free boxes at the task's first operation: reserved by quantity, not taken one by one. */
  free: DatePlan[];
  freeQty: number;
  firstOperation: string | null;
  /** Boxes reserved by me, or at later operations: taken one by one. */
  boxes: DatePlan[];
  /** Task by quantity: what is left at each operation; the worker picks one and starts it. */
  quantity: DatePlan[];
}

/**
 * The worker's production queue, by task. At the task's first operation the worker does not
 * see separate boxes: they reserve as many boards as they will do, and those boxes become theirs.
 */
export function ProductionQueue({ plans, rangePlans = plans }: { plans: DatePlan[]; rangePlans?: DatePlan[] }) {
  const { groups, loose } = useMemo(() => {
    const byTask = new Map<number, TaskGroup>();
    const rest: DatePlan[] = [];
    for (const plan of plans) {
      if (plan.productionTaskId == null) {
        rest.push(plan);
        continue;
      }
      let group = byTask.get(plan.productionTaskId);
      if (!group) {
        group = { taskId: plan.productionTaskId, productName: plan.productName, dueDate: plan.dueDate ?? null, priority: plan.priority ?? null, free: [], freeQty: 0, firstOperation: null, boxes: [], quantity: [] };
        byTask.set(plan.productionTaskId, group);
      }
      if (plan.byQuantity) {
        group.quantity.push(plan);
      } else if (plan.firstStep && !plan.reservedByUserId) {
        group.free.push(plan);
        group.freeQty += plan.quantity ?? 0;
        group.firstOperation = plan.operationName ?? group.firstOperation;
      } else {
        group.boxes.push(plan);
      }
    }
    return { groups: [...byTask.values()].sort((a, b) => byUrgency(a, b) || a.taskId - b.taskId), loose: rest };
  }, [plans]);

  const [reserving, setReserving] = useState<TaskGroup | null>(null);

  return (
    <Stack gap="md">
      {groups.map((group) => (
        <Stack key={group.taskId} gap={6}>
          <Group gap="xs">
            <Text fw={700}>Завдання №{group.taskId}</Text>
            {group.productName && (
              <Text size="sm" c="dimmed">
                {group.productName}
              </Text>
            )}
            <PriorityBadge priority={group.priority} />
            <DueBadge dueDate={group.dueDate} />
          </Group>
          {group.quantity.map((plan) => (
            <QuantityTaskRow key={plan.id} plan={plan} />
          ))}
          {group.free.length > 0 && (
            <Paper withBorder radius="lg" px="md" py="sm">
              <Group justify="space-between" wrap="wrap" gap="sm">
                <Stack gap={2}>
                  <Group gap={6}>
                    {group.firstOperation && (
                      <Badge variant="light" color="slate" tt="none">
                        {group.firstOperation}
                      </Badge>
                    )}
                    <Text size="sm" c="dimmed">
                      вільно {group.freeQty} шт · коробок {group.free.length}
                    </Text>
                  </Group>
                  <Text size="xs" c="dimmed">
                    Вкажіть, скільки плат берете: їх закріплять за вами, іншим вони стануть недоступні.
                  </Text>
                </Stack>
                <Button leftSection={<IconBookmark size={16} />} onClick={() => setReserving(group)}>
                  Зарезервувати
                </Button>
              </Group>
            </Paper>
          )}
          {group.boxes.length > 0 && <TaskList plans={group.boxes} canTake rangePlans={rangePlans} />}
        </Stack>
      ))}
      {loose.length > 0 && <TaskList plans={loose} canTake rangePlans={rangePlans} />}
      {reserving && <ReserveModal group={reserving} onClose={() => setReserving(null)} />}
    </Stack>
  );
}

/** A task by quantity in the queue: how far it is, and «Розпочати» to join the work. */
function QuantityTaskRow({ plan }: { plan: DatePlan }) {
  const start = useAction((id: number) => plansApi.start(id), {
    invalidate: [['plans'], ['journal'], ['production-tasks']],
    success: 'Ви розпочали завдання',
  });
  const total = plan.taskQuantity ?? 0;
  const done = plan.taskDoneQuantity ?? 0;
  return (
    <Paper withBorder radius="lg" px="md" py="sm">
      <Group justify="space-between" wrap="wrap" gap="sm">
        <Stack gap={4} style={{ flex: 1, minWidth: 220 }}>
          <Group gap={6}>
            {plan.operationName && (
              <Badge variant="light" color="slate" tt="none">
                {plan.operationName}
              </Badge>
            )}
            <Badge variant="outline" color="gray" tt="none">
              на кількість
            </Badge>
            <Text size="sm" c="dimmed">
              зроблено {done} з {total} шт · залишилось {plan.quantity ?? 0} шт
            </Text>
          </Group>
          <Progress value={total > 0 ? Math.min(100, (done / total) * 100) : 0} size="sm" radius="xl" />
          {plan.comment && (
            <Text size="xs" c="dimmed">
              {plan.comment}
            </Text>
          )}
          <Text size="xs" c="dimmed">
            Операцію роблять кілька людей одночасно: розпочніть і вказуйте, скільки зробили.
          </Text>
        </Stack>
        <Button
          leftSection={<IconPlayerPlay size={16} />}
          loading={start.pending}
          onClick={() => start.run(plan.id).catch(() => undefined)}
        >
          Розпочати
        </Button>
      </Group>
    </Paper>
  );
}

function ReserveModal({ group, onClose }: { group: TaskGroup; onClose: () => void }) {
  const [quantity, setQuantity] = useState<number | string>(Math.min(100, group.freeQty));
  const reserve = useAction((qty: number) => plansApi.reserve(group.taskId, qty), {
    invalidate: [['plans'], keys.orders],
    success: (boxes) => `Зарезервовано: ${boxes.reduce((sum, box) => sum + (box.quantity ?? 0), 0)} шт, коробок ${boxes.length}`,
  });
  const value = typeof quantity === 'number' ? quantity : Number(quantity) || 0;
  const valid = value >= 1 && value <= group.freeQty;

  return (
    <Modal opened onClose={onClose} title={`Резерв: завдання №${group.taskId}`} radius="lg">
      <Stack>
        <Text size="sm" c="dimmed">
          {group.productName} · вільно {group.freeQty} шт
        </Text>
        <NumberInput
          label="Скільки плат резервуєте"
          min={1}
          max={group.freeQty}
          allowDecimal={false}
          value={quantity}
          onChange={setQuantity}
          error={value > group.freeQty ? `Вільно лише ${group.freeQty} шт` : undefined}
          data-autofocus
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            disabled={!valid}
            loading={reserve.pending}
            onClick={() =>
              reserve
                .run(value)
                .then(onClose)
                .catch(() => undefined)
            }
          >
            Зарезервувати
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
