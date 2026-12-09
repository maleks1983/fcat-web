import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Accordion, Badge, Button, Group, Progress, SegmentedControl, Stack, Table, Text } from '@mantine/core';
import type { BoxReport, DatePlan, ProductionTask } from '../api/types';
import { keys, ordersApi } from '../api/endpoints';
import { groupKey } from '../lib/planGroups';
import { RowActions, WorkBadge } from './common';
import { WORK_COLORS, WORK_LABELS } from '../lib/labels';
import { formatDate, formatDateTime, formatTime } from '../lib/format';

type StateFilter = 'all' | 'waiting' | 'active' | 'done';

const ROWS_PER_GROUP = 8;
const WORK_ORDER = Object.keys(WORK_LABELS);

const stateOf = (plan: DatePlan): Exclude<StateFilter, 'all'> =>
  plan.completed ? 'done' : plan.started ? 'active' : 'waiting';

function StateBadge({ plan }: { plan: DatePlan }) {
  const state = stateOf(plan);
  if (state === 'done') return <Badge color="green" variant="light" tt="none">Виконано</Badge>;
  if (state === 'active') return <Badge color="slate" tt="none">В роботі</Badge>;
  return <Badge color="gray" variant="light" tt="none">Очікує</Badge>;
}

/**
 * Whether the plan is the last step of its task, where boards count as done: the task's last
 * operation, assembly for a parcel without a task, the only step for a plain production task.
 */
const isFinal = (plan: DatePlan, task: ProductionTask | null) => {
  const last = task?.operations[task.operations.length - 1];
  if (last && plan.operationId != null) return plan.operationId === last.id;
  if (plan.rework) return plan.status === 'AWAITING_ASSEMBLY';
  return true;
};


const workOrder = (status: string | null) => {
  const index = WORK_ORDER.indexOf(status ?? '');
  return index < 0 ? 99 : index;
};

interface Group {
  key: string;
  rework: boolean;
  /** Parcel number (rework) or task number (production). */
  title: string;
  productName: string | null;
  /** Production task header, when the parts belong to one. */
  task: ProductionTask | null;
  items: DatePlan[];
  /** Box number inside the task (1..n) by the box id. */
  boxNumbers: Map<number, number>;
  /** Boxes the flashers packed for this task (production). */
  boxes: BoxReport[];
  boxed: number;
  total: number;
  done: number;
  active: number;
  /** Share of the whole operation chain done, 0..100. */
  percent: number;
  waitingCount: number;
  activeCount: number;
  doneCount: number;
}

/**
 * The admin's task list: one block per parcel (rework) or task (production, its boxes inside) with its
 * progress, the tasks inside it as a compact table. Workers take the tasks; with
 * onEdit/onDelete the admin can also change or remove one from its row.
 */
export function PlanOverview({
  plans,
  day,
  boxes,
  tasks,
  onEdit,
  onDelete,
  onDeleteTask,
  limit,
  moreLink,
}: {
  plans: DatePlan[];
  /** Show only this many groups (the ones with work left first), with a link to the rest. */
  limit?: number;
  moreLink?: string;
  /** Box reports of the plans: shown inside their production task. */
  boxes?: BoxReport[];
  /** The day shown: tasks planned for another day are marked with their date. */
  day?: string;
  /** Production tasks the plans are parts of: their headers. */
  tasks?: ProductionTask[];
  /** Deletes a whole production task with its parts. */
  onDeleteTask?: (task: ProductionTask) => void;
  onEdit?: (plan: DatePlan) => void;
  onDelete?: (plan: DatePlan) => void;
}) {
  const withActions = Boolean(onEdit || onDelete);
  const [filter, setFilter] = useState<StateFilter>('all');
  // A parcel's size is the order's quantity, not the sum of its stages.
  const hasRework = plans.some((plan) => plan.rework);
  const orders = useQuery({ queryKey: keys.orders, queryFn: ordersApi.list, enabled: hasRework, staleTime: 60_000 });

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, DatePlan[]>();
    for (const plan of plans) map.set(groupKey(plan), [...(map.get(groupKey(plan)) ?? []), plan]);
    return [...map.entries()]
      .map(([key, all]) => {
        const first = all[0];
        const taskId = all.find((p) => p.productionTaskId != null)?.productionTaskId;
        const task = (tasks ?? []).find((t) => t.id === taskId) ?? null;
        const order = first.rework ? (orders.data ?? []).find((o) => o.id === first.orderRequestId) : undefined;
        const ids = new Set(all.map((p) => p.id));
        const taskBoxes = (boxes ?? []).filter((box) => box.datePlanId != null && ids.has(box.datePlanId));
        const qty = (p: DatePlan) => p.actualQuantity ?? p.quantity ?? 0;
        // Production boxes are numbered 1..n inside their task; operations follow the task's order.
        const boxNumbers = new Map(
          [...new Set(all.map((p) => p.boxId ?? p.id))].sort((a, b) => a - b).map((id, i) => [id, i + 1]),
        );
        const opOrder = (p: DatePlan) => task?.operations.findIndex((op) => op.id === p.operationId) ?? -1;
        const items = all
          .filter((p) => filter === 'all' || stateOf(p) === filter)
          .sort(
            (a, b) =>
              (boxNumbers.get(a.boxId ?? a.id) ?? 0) - (boxNumbers.get(b.boxId ?? b.id) ?? 0) ||
              opOrder(a) - opOrder(b) ||
              workOrder(a.status) - workOrder(b.status) ||
              a.planDate.localeCompare(b.planDate) ||
              a.id - b.id,
          );
        const total = task
          ? task.quantity
          : (order?.quantity ??
            all.filter((p) => !p.rework || p.status === all[0].status).reduce((sum, p) => sum + (p.quantity ?? 0), 0));
        return {
          key,
          percent: chainPercent(all, task, total),
          rework: Boolean(first.rework),
          title: first.rework
            ? `Посилка №${first.trackingNumberIn ?? first.orderRequestId}`
            : `Завдання №${first.productionTaskId ?? first.id}`,
          productName: first.productName,
          task,
          items,
          boxNumbers,
          boxes: taskBoxes,
          boxed: taskBoxes.reduce((sum, box) => sum + (box.quantity ?? 0), 0),
          // Done box by box at the last step; the total is what the admin set or the parcel holds.
          total,
          done: all.filter((p) => p.completed && isFinal(p, task)).reduce((sum, p) => sum + qty(p), 0),
          active: all.filter((p) => p.started && !p.completed && isFinal(p, task)).reduce((sum, p) => sum + (p.quantity ?? 0), 0),
          waitingCount: all.filter((p) => stateOf(p) === 'waiting').length,
          activeCount: all.filter((p) => stateOf(p) === 'active').length,
          doneCount: all.filter((p) => stateOf(p) === 'done').length,
        };
      })
      .sort((a, b) =>
        // Groups with work left come first; then by parcel or task number.
        Number(a.waitingCount + a.activeCount === 0) - Number(b.waitingCount + b.activeCount === 0) ||
        a.title.localeCompare(b.title, 'uk', { numeric: true }),
      );
  }, [plans, boxes, tasks, filter, orders.data]);

  const [expanded, setExpanded] = useState<string[]>([]);
  const [showAll, setShowAll] = useState<Record<string, boolean>>({});

  return (
    <Stack gap="sm">
      <SegmentedControl
        value={filter}
        onChange={(value) => setFilter(value as StateFilter)}
        data={[
          { value: 'all', label: `Усі ${plans.length}` },
          { value: 'waiting', label: `Очікують ${plans.filter((p) => stateOf(p) === 'waiting').length}` },
          { value: 'active', label: `В роботі ${plans.filter((p) => stateOf(p) === 'active').length}` },
          { value: 'done', label: `Виконані ${plans.filter((p) => stateOf(p) === 'done').length}` },
        ]}
        w={{ base: '100%', sm: 'auto' }}
        style={{ alignSelf: 'flex-start' }}
      />
      <Accordion multiple variant="separated" radius="lg" value={expanded} onChange={setExpanded} chevronPosition="right">
        {groups
          .filter((group) => group.items.length > 0)
          .slice(0, limit)
          .map((group) => {
            const color = group.rework ? 'orange' : (WORK_COLORS[group.items[0]?.status ?? ''] ?? 'brand');
            const rows = showAll[group.key] ? group.items : group.items.slice(0, ROWS_PER_GROUP);
            return (
              <Accordion.Item key={group.key} value={group.key}>
                <Accordion.Control>
                  <Stack gap={6}>
                    <Group justify="space-between" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <Text fw={700}>{group.title}</Text>
                        {group.productName && (
                          <Text size="sm" c="dimmed">
                            {group.productName}
                          </Text>
                        )}
                        <Text fw={700}>
                          · {group.done} / {group.total} шт
                        </Text>
                        <Badge variant="light" color={group.percent >= 100 ? 'green' : 'slate'} tt="none" size="lg">
                          {group.percent}%
                        </Badge>
                        {!group.rework ? (
                          <Text size="sm" c="dimmed">
                            коробок {group.boxNumbers.size} · з діапазонами {group.boxed} шт
                          </Text>
                        ) : (
                          group.task && (
                            <Text size="sm" c="dimmed">
                              коробок {group.boxNumbers.size}
                            </Text>
                          )
                        )}
                      </Group>
                      <Group gap={6}>
                        {group.waitingCount > 0 && (
                          <Badge variant="light" color="gray" tt="none">очікує {group.waitingCount}</Badge>
                        )}
                        {group.activeCount > 0 && (
                          <Badge variant="light" color="slate" tt="none">в роботі {group.activeCount}</Badge>
                        )}
                        {group.doneCount > 0 && (
                          <Badge variant="light" color="green" tt="none">готово {group.doneCount}</Badge>
                        )}
                      </Group>
                    </Group>
                    <Progress.Root size="md" radius="xl">
                      <Progress.Section value={group.percent} color={color} />
                      <Progress.Section value={pct(group.active, group.total)} color={color} style={{ opacity: 0.35 }} />
                    </Progress.Root>
                  </Stack>
                </Accordion.Control>
                <Accordion.Panel>
                  {group.task && <TaskHeader task={group.task} onDelete={onDeleteTask} />}
                  <Table.ScrollContainer minWidth={0}>
                    <Table verticalSpacing={6} highlightOnHover className="fit-table" data-scroll>
                      <Table.Tbody>
                        {rows.map((plan) => (
                          <Table.Tr key={plan.id}>
                            <Table.Td>
                              {plan.status && !plan.operationName ? (
                                <WorkBadge status={plan.status} />
                              ) : (
                                <Group gap={6} wrap="nowrap">
                                  <Text size="sm" fw={500}>
                                    Коробка {group.boxNumbers.get(plan.boxId ?? plan.id)}
                                  </Text>
                                  {plan.operationName && (
                                    <Badge variant="light" color="gray" tt="none">
                                      {plan.operationName}
                                    </Badge>
                                  )}
                                </Group>
                              )}
                              {day && plan.planDate !== day && (
                                <Text size="xs" c="dimmed">
                                  план на {formatDate(plan.planDate)}
                                </Text>
                              )}
                            </Table.Td>
                            <Table.Td ta="right" fw={700}>
                              {plan.actualQuantity ?? plan.quantity}
                            </Table.Td>
                            <Table.Td>
                              <StateBadge plan={plan} />
                            </Table.Td>
                            <Table.Td>
                              <Text size="sm">{plan.startedBy ?? '—'}</Text>
                              {plan.startedAt && (
                                <Text size="xs" c="dimmed">
                                  {plan.completedAt
                                    ? `${formatTime(plan.startedAt)}–${formatTime(plan.completedAt)}`
                                    : `з ${formatTime(plan.startedAt)}`}
                                </Text>
                              )}
                            </Table.Td>
                            {withActions && (
                              <Table.Td w={1}>
                                <Group gap={2} wrap="nowrap" justify="flex-end">
                                  <RowActions
                                    onEdit={onEdit && (() => onEdit(plan))}
                                    onDelete={onDelete && (() => onDelete(plan))}
                                  />
                                </Group>
                              </Table.Td>
                            )}
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Table.ScrollContainer>
                  {!group.rework && <TaskBoxes boxes={group.boxes} plans={group.items} numbers={group.boxNumbers} />}
                  {group.items.length > ROWS_PER_GROUP && (
                    <Button
                      variant="subtle"
                      size="xs"
                      mt="xs"
                      onClick={() => setShowAll((value) => ({ ...value, [group.key]: !value[group.key] }))}
                    >
                      {showAll[group.key] ? 'Згорнути' : `Показати всі (${group.items.length})`}
                    </Button>
                  )}
                </Accordion.Panel>
              </Accordion.Item>
            );
          })}
      </Accordion>
      {limit != null && groups.filter((group) => group.items.length > 0).length > limit && moreLink && (
        <Button component={Link} to={moreLink} variant="subtle" size="xs" style={{ alignSelf: 'flex-start' }}>
          Показати всі ({groups.filter((group) => group.items.length > 0).length})
        </Button>
      )}
    </Stack>
  );
}

/** What the admin set when starting the production task: customer, operations, parts. */
function TaskHeader({ task, onDelete }: { task: ProductionTask; onDelete?: (task: ProductionTask) => void }) {
  return (
    <Group justify="space-between" align="flex-start" mb="xs" wrap="wrap" gap="xs">
      <Stack gap={2}>
        <Text size="sm">
          <Text span c="dimmed">
            Початок:
          </Text>{' '}
          {formatDate(task.startDate)} ·{' '}
          <Text span c="dimmed">
            Замовник:
          </Text>{' '}
          {task.clientName ?? '—'} ·{' '}
          <Text span c="dimmed">
            Частини:
          </Text>{' '}
          {task.partSize ? `по ${task.partSize} шт` : 'одна'}
        </Text>
        {task.operations.length > 0 && (
          <Text size="sm">
            <Text span c="dimmed">
              Операції:
            </Text>{' '}
            {task.operations.map((op) => op.name).join(' → ')}
          </Text>
        )}
        {task.comment && (
          <Text size="sm" c="dimmed">
            {task.comment}
          </Text>
        )}
      </Stack>
      {onDelete && (
        <Button variant="subtle" color="red" size="xs" onClick={() => onDelete(task)}>
          Видалити завдання
        </Button>
      )}
    </Group>
  );
}

/** The boxes a flasher packed for a production task: number, quantity, serial ranges. */
function TaskBoxes({
  boxes,
  plans,
  numbers,
}: {
  boxes: BoxReport[];
  plans: DatePlan[];
  numbers: Map<number, number>;
}) {
  const boxOf = (box: BoxReport) => {
    const plan = plans.find((p) => p.id === box.datePlanId);
    return plan ? numbers.get(plan.boxId ?? plan.id) : undefined;
  };
  if (!boxes.length) {
    return (
      <Text size="sm" c="dimmed" mt="xs">
        Діапазонів ще немає: їх задає прошивальник
      </Text>
    );
  }
  return (
    <Stack gap={4} mt="sm">
      <Text size="sm" fw={600}>
        Діапазони від прошивальника
      </Text>
      <Table.ScrollContainer minWidth={0}>
        <Table verticalSpacing={4} className="fit-table" data-scroll>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Коробка</Table.Th>
              <Table.Th>№ у прошивальника</Table.Th>
              <Table.Th ta="right">Шт</Table.Th>
              <Table.Th>Діапазони</Table.Th>
              <Table.Th>Прошивальник</Table.Th>
              <Table.Th>Час</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {boxes.map((box) => (
              <Table.Tr key={`${box.boxNumber}-${box.createdAt}`}>
                <Table.Td fw={600}>{boxOf(box) ?? '—'}</Table.Td>
                <Table.Td>{box.boxNumber}</Table.Td>
                <Table.Td ta="right">{box.quantity ?? '—'}</Table.Td>
                <Table.Td>
                  <Text size="sm" ff="monospace">
                    {box.serialNumbersText || '—'}
                  </Text>
                </Table.Td>
                <Table.Td>{box.performedBy || '—'}</Table.Td>
                <Table.Td>
                  <Text size="xs" c="dimmed">
                    {box.createdAt ? formatDateTime(box.createdAt) : '—'}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

/** The rework stages a parcel without a task goes through, in order. */
const REWORK_STEPS = ['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY'];

/**
 * How much of the whole chain is done: every box counts its operations behind it (the box's
 * latest step, plus that step when it is finished). Boxes that finished on earlier days are no
 * longer listed, so the quantity not seen at all counts as having passed the whole chain.
 */
function chainPercent(plans: DatePlan[], task: ProductionTask | null, total: number): number {
  const steps = task?.operations.length ? task.operations.length : plans[0]?.rework ? REWORK_STEPS.length : 1;
  const stepOf = (plan: DatePlan) => {
    if (task?.operations.length) return Math.max(0, task.operations.findIndex((op) => op.id === plan.operationId));
    if (plan.rework) return Math.max(0, REWORK_STEPS.indexOf(plan.status ?? ''));
    return 0;
  };
  const latest = new Map<number, DatePlan>();
  for (const plan of plans) {
    const box = plan.boxId ?? plan.id;
    const seen = latest.get(box);
    if (!seen || stepOf(plan) > stepOf(seen) || (stepOf(plan) === stepOf(seen) && plan.id > seen.id)) latest.set(box, plan);
  }
  let units = 0;
  let seenQty = 0;
  for (const plan of latest.values()) {
    const qty = plan.completed ? (plan.actualQuantity ?? plan.quantity ?? 0) : (plan.quantity ?? 0);
    seenQty += qty;
    units += qty * (stepOf(plan) + (plan.completed ? 1 : 0));
  }
  units += Math.max(0, total - seenQty) * steps;
  return total > 0 ? Math.min(100, Math.round((units / (total * steps)) * 100)) : 0;
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.min(100, (part / total) * 100) : 0;
}
