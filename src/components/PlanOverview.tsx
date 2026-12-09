import { useMemo, useState } from 'react';
import { Accordion, Badge, Button, Group, Progress, SegmentedControl, Stack, Table, Text } from '@mantine/core';
import type { BoxReport, DatePlan, ProductionTask } from '../api/types';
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

/** Rework is grouped by the client's parcel (order), production by the production task. */
const groupKey = (plan: DatePlan) =>
  plan.rework
    ? `parcel:${plan.orderRequestId}`
    : plan.productionTaskId
      ? `task:${plan.productionTaskId}`
      : `plan:${plan.id}`;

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
  /** Boxes the flashers packed for this task (production). */
  boxes: BoxReport[];
  boxed: number;
  total: number;
  done: number;
  active: number;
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
}: {
  plans: DatePlan[];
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

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, DatePlan[]>();
    for (const plan of plans) map.set(groupKey(plan), [...(map.get(groupKey(plan)) ?? []), plan]);
    return [...map.entries()]
      .map(([key, all]) => {
        const first = all[0];
        const task = (tasks ?? []).find((t) => t.id === first.productionTaskId) ?? null;
        const ids = new Set(all.map((p) => p.id));
        const taskBoxes = (boxes ?? []).filter((box) => box.datePlanId != null && ids.has(box.datePlanId));
        const qty = (p: DatePlan) => p.actualQuantity ?? p.quantity ?? 0;
        const items = all
          .filter((p) => filter === 'all' || stateOf(p) === filter)
          .sort((a, b) => workOrder(a.status) - workOrder(b.status) || a.planDate.localeCompare(b.planDate) || a.id - b.id);
        return {
          key,
          rework: Boolean(first.rework),
          title: first.rework
            ? `Посилка №${first.trackingNumberIn ?? first.orderRequestId}`
            : `Завдання №${first.productionTaskId ?? first.id}`,
          productName: first.productName,
          task,
          items,
          boxes: taskBoxes,
          boxed: taskBoxes.reduce((sum, box) => sum + (box.quantity ?? 0), 0),
          total: all.reduce((sum, p) => sum + (p.quantity ?? 0), 0),
          done: all.filter((p) => p.completed).reduce((sum, p) => sum + qty(p), 0),
          active: all.filter((p) => p.started && !p.completed).reduce((sum, p) => sum + (p.quantity ?? 0), 0),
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
  }, [plans, boxes, tasks, filter]);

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
                        {!group.rework && (
                          <Text size="sm" c="dimmed">
                            у коробках {group.boxed} шт · коробок {group.boxes.length}
                          </Text>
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
                      <Progress.Section value={pct(group.done, group.total)} color={color} />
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
                              {plan.status ? (
                                <WorkBadge status={plan.status} />
                              ) : (
                                <Text size="sm">Частина</Text>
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
                  {!group.rework && <TaskBoxes boxes={group.boxes} />}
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
function TaskBoxes({ boxes }: { boxes: BoxReport[] }) {
  if (!boxes.length) {
    return (
      <Text size="sm" c="dimmed" mt="xs">
        Коробок ще немає: їх формує прошивальник
      </Text>
    );
  }
  return (
    <Stack gap={4} mt="sm">
      <Text size="sm" fw={600}>
        Коробки
      </Text>
      <Table.ScrollContainer minWidth={0}>
        <Table verticalSpacing={4} className="fit-table" data-scroll>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>№</Table.Th>
              <Table.Th ta="right">Шт</Table.Th>
              <Table.Th>Діапазони</Table.Th>
              <Table.Th>Прошивальник</Table.Th>
              <Table.Th>Час</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {boxes.map((box) => (
              <Table.Tr key={`${box.boxNumber}-${box.createdAt}`}>
                <Table.Td fw={600}>{box.boxNumber}</Table.Td>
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

function pct(part: number, total: number): number {
  return total > 0 ? Math.min(100, (part / total) * 100) : 0;
}
