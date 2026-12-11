import { Fragment, useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Accordion, ActionIcon, Badge, Button, Group, Progress, SegmentedControl, Stack, Table, Text, Tooltip } from '@mantine/core';
import { IconChevronDown, IconChevronRight, IconPencil } from '@tabler/icons-react';
import type { BoxReport, DatePlan, ProductionTask, Priority } from '../api/types';
import { keys, ordersApi, productionTasksApi } from '../api/endpoints';
import { useAction } from '../lib/mutations';
import { groupKey } from '../lib/planGroups';
import { RowActions, WorkBadge } from './common';
import { WORK_COLORS, WORK_LABELS } from '../lib/labels';
import { byUrgency } from '../lib/priority';
import { DueBadge, PriorityBadge } from './Deadline';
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
  /** Deadline and priority of the task (or of the parcel). */
  dueDate: string | null;
  priority: Priority | null;
  /** Production task header, when the parts belong to one. */
  task: ProductionTask | null;
  items: DatePlan[];
  /** Every plan of the group, whatever the filter: a box's row shows its whole way. */
  all: DatePlan[];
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
  /** Each operation of the chain with the share of the boards that passed it. */
  steps: { name: string; percent: number }[];
  client: string | null;
  waitingCount: number;
  activeCount: number;
  doneCount: number;
  /** Task by quantity: how many workers are on it now. */
  workers: number;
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
  onEditTask,
  limit,
  moreLink,
  focusTaskId,
}: {
  plans: DatePlan[];
  /** Opens this task's block and scrolls to it (a link from the search). */
  focusTaskId?: number | null;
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
  /** Edits a whole production task: date, client, comment for all its boxes, quantity. */
  onEditTask?: (task: ProductionTask) => void;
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
        // A task by quantity: no boxes, its progress is the sum of the workers' reports.
        const quantityDone = task?.byQuantity
          ? (task.doneQuantity ?? all.filter((p) => p.completed).reduce((sum, p) => sum + qty(p), 0))
          : 0;
        // Each operation of a task by quantity counts apart: its own reports against the quantity.
        const opSteps = task?.byQuantity
          ? task.operations.map((op) => ({
              name: op.name,
              percent: Math.round(pct(task.operationsDone?.find((d) => d.operationId === op.id)?.done ?? 0, total)),
            }))
          : [];
        const progress = task?.byQuantity
          ? {
              percent: opSteps.length ? Math.round(opSteps.reduce((sum, step) => sum + step.percent, 0) / opSteps.length) : 0,
              steps: opSteps,
            }
          : chainProgress(all, task, total);
        return {
          key,
          ...progress,
          client: task?.clientName ?? order?.clientName ?? null,
          rework: Boolean(first.rework),
          title: first.rework
            ? `Посилка №${first.trackingNumberIn ?? first.orderRequestId}`
            : `Завдання №${first.productionTaskId ?? first.id}`,
          productName: first.productName,
          // The task's deadline and priority; boxes of an old parcel without a task carry the parcel's.
          dueDate: task?.dueDate ?? all.find((p) => p.dueDate)?.dueDate ?? null,
          priority: task?.priority ?? all.find((p) => p.priority)?.priority ?? null,
          task,
          items,
          all,
          boxNumbers,
          boxes: taskBoxes,
          boxed: taskBoxes.reduce((sum, box) => sum + (box.quantity ?? 0), 0),
          // Done box by box at the last step; the total is what the admin set or the parcel holds.
          total,
          done: task?.byQuantity
            ? quantityDone
            : all.filter((p) => p.completed && isFinal(p, task)).reduce((sum, p) => sum + qty(p), 0),
          active: task?.byQuantity
            ? 0
            : all.filter((p) => p.started && !p.completed && isFinal(p, task)).reduce((sum, p) => sum + (p.quantity ?? 0), 0),
          workers: task?.byQuantity ? all.filter((p) => p.started && !p.completed).length : 0,
          waitingCount: all.filter((p) => stateOf(p) === 'waiting').length,
          activeCount: all.filter((p) => stateOf(p) === 'active').length,
          doneCount: all.filter((p) => stateOf(p) === 'done').length,
        };
      })
      .sort((a, b) =>
        // Groups with work left come first, the urgent and the nearest deadline on top; then by number.
        Number(a.waitingCount + a.activeCount === 0) - Number(b.waitingCount + b.activeCount === 0) ||
        byUrgency(a, b) ||
        a.title.localeCompare(b.title, 'uk', { numeric: true }),
      );
  }, [plans, boxes, tasks, filter, orders.data]);

  const [expanded, setExpanded] = useState<string[]>([]);
  // A link from the search names a task: open its block once it is loaded and bring it into view.
  // The state follows the link while rendering; the effect only scrolls.
  const [focused, setFocused] = useState<string | null>(null);
  const focusGroup = focusTaskId
    ? groups.find((g) => g.task?.id === focusTaskId || g.all.some((p) => p.productionTaskId === focusTaskId))
    : undefined;
  if (focusGroup && focused !== focusGroup.key) {
    setFocused(focusGroup.key);
    if (!expanded.includes(focusGroup.key)) setExpanded([...expanded, focusGroup.key]);
  }
  useEffect(() => {
    if (!focused) return;
    const timer = window.setTimeout(
      () => document.getElementById(`plan-group-${focused}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      100,
    );
    return () => window.clearTimeout(timer);
  }, [focused]);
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
            // A task's boxes in number order: one row each, its operations inside.
            const groupBoxIds = [...new Set(group.items.map((p) => p.boxId ?? p.id))].sort(
              (a, b) => (group.boxNumbers.get(a) ?? 0) - (group.boxNumbers.get(b) ?? 0),
            );
            const boxRows = showAll[group.key] ? groupBoxIds : groupBoxIds.slice(0, ROWS_PER_GROUP);
            return (
              <Accordion.Item key={group.key} value={group.key} id={`plan-group-${group.key}`}>
                <Group gap={0} wrap="nowrap" align="flex-start">
                  <Accordion.Control style={{ flex: 1 }}>
                    <Stack gap={6}>
                      <Group justify="space-between" wrap="wrap" gap="xs">
                        <Group gap="xs">
                          <Text fw={700}>{group.title}</Text>
                          {group.productName && (
                            <Text size="sm" c="dimmed">
                              {group.productName}
                            </Text>
                          )}
                          {group.client && (
                            <Text size="sm" fw={600}>
                              {group.client}
                            </Text>
                          )}
                          <Text fw={700}>· {group.total} шт</Text>
                          {group.task?.byQuantity ? (
                            <Text size="sm" c="dimmed">
                              на кількість · пройшли всі операції {group.done} · працюють {group.workers}
                            </Text>
                          ) : !group.rework ? (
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
                          <PriorityBadge priority={group.priority} />
                          <DueBadge dueDate={group.dueDate} done={group.waitingCount + group.activeCount === 0} />
                          {!group.rework && group.boxed > group.total && (
                            <Badge variant="filled" color="red" tt="none" title="Прошивальники запакували більше плат, ніж у завданні">
                              прошито більше на {group.boxed - group.total} шт
                            </Badge>
                          )}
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
                      {group.steps.length > 0 && (
                        <Group gap={6}>
                          {group.steps.map((step, index) => (
                            <Badge
                              key={`${index}-${step.name}`}
                              variant="light"
                              color={step.percent >= 100 ? 'green' : step.percent > 0 ? 'slate' : 'gray'}
                              tt="none"
                              size="lg"
                            >
                              {step.name} {step.percent}%
                            </Badge>
                          ))}
                        </Group>
                      )}
                      <Progress.Root size="md" radius="xl">
                        <Progress.Section value={group.percent} color={color} />
                        <Progress.Section value={pct(group.active, group.total)} color={color} style={{ opacity: 0.35 }} />
                      </Progress.Root>
                    </Stack>
                  </Accordion.Control>
                  {group.task && onEditTask && (
                    <Tooltip label="Редагувати завдання">
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="lg"
                        mt="sm"
                        mr="xs"
                        aria-label="Редагувати завдання"
                        onClick={() => onEditTask(group.task!)}
                      >
                        <IconPencil size={18} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
                <Accordion.Panel>
                  {group.task && (
                    <TaskHeader
                      task={group.task}
                      onDelete={onDeleteTask}
                      onEdit={onEditTask}
                      canClose={Boolean(onDeleteTask && group.task.byQuantity && group.all.some((p) => !p.started && !p.completed))}
                    />
                  )}
                  {group.task && !group.task.byQuantity ? (
                    <BoxList
                      group={group}
                      boxIds={boxRows}
                      day={day}
                      withActions={withActions}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ) : (
                    <Table.ScrollContainer minWidth={0}>
                      <Table verticalSpacing={6} highlightOnHover className="fit-table" data-scroll>
                        <Table.Tbody>
                          {rows.map((plan) => (
                            <PlanRow
                              key={plan.id}
                              plan={plan}
                              boxNumber={group.boxNumbers.get(plan.boxId ?? plan.id)}
                              hideBox={Boolean(plan.byQuantity)}
                              day={day}
                              withActions={withActions}
                              onEdit={onEdit}
                              onDelete={onDelete}
                            />
                          ))}
                        </Table.Tbody>
                      </Table>
                    </Table.ScrollContainer>
                  )}
                  {(group.task && !group.task.byQuantity ? groupBoxIds.length : group.items.length) > ROWS_PER_GROUP && (
                    <Button
                      variant="subtle"
                      size="xs"
                      mt="xs"
                      onClick={() => setShowAll((value) => ({ ...value, [group.key]: !value[group.key] }))}
                    >
                      {showAll[group.key]
                        ? 'Згорнути'
                        : `Показати всі (${group.task && !group.task.byQuantity ? groupBoxIds.length : group.items.length})`}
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

/** One step of a box (or one stage of a parcel): operation, quantity, state, who and when. */
function PlanRow({
  plan,
  boxNumber,
  day,
  withActions,
  onEdit,
  onDelete,
  hideBox = false,
}: {
  plan: DatePlan;
  boxNumber?: number;
  day?: string;
  withActions: boolean;
  onEdit?: (plan: DatePlan) => void;
  onDelete?: (plan: DatePlan) => void;
  hideBox?: boolean;
}) {
  return (
      <Table.Tr>
        <Table.Td>
          {plan.status && !plan.operationName ? (
            <WorkBadge status={plan.status} />
          ) : (
            <Group gap={6} wrap="nowrap">
              {!hideBox && (
                <Text size="sm" fw={500}>
                  Коробка {boxNumber}
                </Text>
              )}
              {plan.operationName && (
                <Badge variant="light" color="gray" tt="none">
                  {plan.operationName}
                </Badge>
              )}
              {plan.byQuantity && (
                <Text size="sm" c="dimmed">
                  {plan.completed ? 'звіт' : plan.started ? 'працює' : 'залишок'}
                </Text>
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
          {/* A worker on a task by quantity has made nothing reported yet. */}
          {plan.byQuantity && plan.started && !plan.completed ? '—' : (plan.actualQuantity ?? plan.quantity)}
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
  );
}

/**
 * A task's boxes, one row each: number, current operation, serial ranges, quantity and how far the
 * box got along the task's operations. A click opens the box: each operation with who did it and
 * the flasher's box reports.
 */
function BoxList({
  group,
  boxIds,
  day,
  withActions,
  onEdit,
  onDelete,
}: {
  group: Group;
  boxIds: number[];
  day?: string;
  withActions: boolean;
  onEdit?: (plan: DatePlan) => void;
  onDelete?: (plan: DatePlan) => void;
}) {
  const [open, setOpen] = useState<number[]>([]);
  const operations = group.task?.operations ?? [];
  const stepOf = (plan: DatePlan) => operations.findIndex((op) => op.id === plan.operationId);
  const columns = 6;
  return (
    <Table.ScrollContainer minWidth={0}>
      <Table verticalSpacing={6} highlightOnHover className="fit-table" data-scroll>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Коробка</Table.Th>
            <Table.Th>Зараз</Table.Th>
            <Table.Th>Діапазон</Table.Th>
            <Table.Th ta="right">Шт</Table.Th>
            <Table.Th>Виконано</Table.Th>
            <Table.Th>Хто</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {boxIds.map((boxId) => {
            const plans = group.all
              .filter((p) => (p.boxId ?? p.id) === boxId)
              .sort((a, b) => stepOf(a) - stepOf(b) || a.id - b.id);
            const current = plans[plans.length - 1];
            if (!current) return null;
            const ids = new Set(plans.map((p) => p.id));
            const reports = group.boxes.filter((box) => box.datePlanId != null && ids.has(box.datePlanId));
            const passed = Math.max(0, stepOf(current)) + (current.completed ? 1 : 0);
            const percent = operations.length
              ? Math.round((passed / operations.length) * 100)
              : current.completed
                ? 100
                : 0;
            const finished = percent >= 100;
            const isOpen = open.includes(boxId);
            const toggle = () => setOpen((list) => (isOpen ? list.filter((id) => id !== boxId) : [...list, boxId]));
            return (
              <Fragment key={boxId}>
                <Table.Tr onClick={toggle} style={{ cursor: 'pointer' }}>
                  <Table.Td>
                    <Group gap={6} wrap="nowrap">
                      {isOpen ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                      <Text size="sm" fw={600}>
                        Коробка {group.boxNumbers.get(boxId)}
                      </Text>
                    </Group>
                    {day && !current.completed && current.planDate !== day && (
                      <Text size="xs" c="dimmed" pl={20}>
                        план на {formatDate(current.planDate)}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {finished ? (
                      <Badge color="green" variant="light" tt="none">
                        Готово
                      </Badge>
                    ) : (
                      <Group gap={6} wrap="nowrap">
                        {current.operationName && (
                          <Badge variant="light" color="gray" tt="none">
                            {current.operationName}
                          </Badge>
                        )}
                        <StateBadge plan={current} />
                      </Group>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" ff="monospace">
                      {reports.map((box) => box.serialNumbersText).filter(Boolean).join(', ') || '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right" fw={700}>
                    {current.actualQuantity ?? current.quantity}
                  </Table.Td>
                  <Table.Td miw={140}>
                    <Group gap={8} wrap="nowrap">
                      <Progress value={percent} color={finished ? 'green' : 'brand'} size="sm" radius="xl" w={80} />
                      <Text size="sm" fw={600}>
                        {percent}%
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{finished ? '—' : (current.startedBy ?? '—')}</Text>
                  </Table.Td>
                </Table.Tr>
                {isOpen && (
                  <Table.Tr>
                    <Table.Td colSpan={columns} bg="var(--mantine-color-default-hover)">
                      <Stack gap="xs" py={4} pl={20}>
                        <Table verticalSpacing={4} className="fit-table">
                          <Table.Tbody>
                            {plans.map((plan) => (
                              <PlanRow
                                key={plan.id}
                                plan={plan}
                                day={day}
                                hideBox
                                withActions={withActions}
                                onEdit={onEdit}
                                onDelete={onDelete}
                              />
                            ))}
                          </Table.Tbody>
                        </Table>
                        {reports.length > 0 ? (
                          <Stack gap={2}>
                            {reports.map((box) => (
                              <Text key={`${box.boxNumber}-${box.createdAt}`} size="xs" c="dimmed">
                                Коробка прошивальника №{box.boxNumber} · {box.quantity ?? '—'} шт ·{' '}
                                <Text span ff="monospace" size="xs">
                                  {box.serialNumbersText || '—'}
                                </Text>{' '}
                                · {box.performedBy || '—'} · {box.createdAt ? formatDateTime(box.createdAt) : '—'}
                              </Text>
                            ))}
                          </Stack>
                        ) : (
                          <Text size="xs" c="dimmed">
                            Діапазонів ще немає: їх задає прошивальник
                          </Text>
                        )}
                      </Stack>
                    </Table.Td>
                  </Table.Tr>
                )}
              </Fragment>
            );
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
/** What the admin set when starting the production task: customer, operations, parts. */
function TaskHeader({
  task,
  onDelete,
  onEdit,
  canClose,
}: {
  task: ProductionTask;
  onDelete?: (task: ProductionTask) => void;
  onEdit?: (task: ProductionTask) => void;
  /** Task by quantity with work left: the admin may close it early. */
  canClose?: boolean;
}) {
  const close = useAction((id: number) => productionTasksApi.close(id), {
    invalidate: [['plans'], ['production-tasks']],
    success: 'Завдання закрито',
  });
  return (
    <Group justify="space-between" align="flex-start" mb="xs" wrap="wrap" gap="xs">
      <Stack gap={2}>
        <Text size="sm">
          <Text span c="dimmed">
            Початок:
          </Text>{' '}
          {formatDate(task.startDate)} ·{' '}
          {task.dueDate && (
            <>
              <Text span c="dimmed">
                Термін:
              </Text>{' '}
              {formatDate(task.dueDate)} ·{' '}
            </>
          )}
          <Text span c="dimmed">
            Замовник:
          </Text>{' '}
          {task.clientName ?? '—'} ·{' '}
          {task.byQuantity ? (
            <Text span c="dimmed">
              На кількість:{' '}
              {task.operations
                .map((op) => `${op.name} ${task.operationsDone?.find((d) => d.operationId === op.id)?.done ?? 0}`)
                .join(' · ')}{' '}
              з {task.quantity} шт
            </Text>
          ) : (
            <>
              <Text span c="dimmed">
                Частини:
              </Text>{' '}
              {task.partSize ? `по ${task.partSize} шт` : 'одна'}
            </>
          )}
        </Text>
        {task.operations.length > 0 && (
          <Text size="sm">
            <Text span c="dimmed">
              Операції:
            </Text>{' '}
            {task.operations
              .map((op) => {
                const steps = (task.steps ?? []).filter((step) => step.parentId === op.id);
                return steps.length ? `${op.name} (${steps.map((step) => step.name).join(', ')})` : op.name;
              })
              .join(task.byQuantity ? ', ' : ' → ')}
          </Text>
        )}
        {task.comment && (
          <Text size="sm">
            <Text span c="dimmed">
              Коментар:
            </Text>{' '}
            {task.comment}
          </Text>
        )}
      </Stack>
      <Group gap={4}>
        {onEdit && (
          <Button variant="light" size="xs" onClick={() => onEdit(task)}>
            Редагувати завдання
          </Button>
        )}
        {canClose && (
          <Tooltip label="Нові працівники не зможуть розпочати; ті, хто працює, вкажуть зроблене">
            <Button
              variant="light"
              color="gray"
              size="xs"
              loading={close.pending}
              onClick={() => close.run(task.id).catch(() => undefined)}
            >
              Закрити завдання
            </Button>
          </Tooltip>
        )}
        {onDelete && (
          <Button variant="subtle" color="red" size="xs" onClick={() => onDelete(task)}>
            Видалити завдання
          </Button>
        )}
      </Group>
    </Group>
  );
}

/** The rework stages a parcel without a task goes through, in order. */
const REWORK_STEPS = ['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY'];

/**
 * How far the boards got along the chain: for each operation the share of the quantity that
 * passed it, and the whole chain's share. Every box counts by its latest step (that step too when
 * it is finished). Boxes finished on earlier days are no longer listed, so the quantity not seen
 * at all counts as having passed every operation.
 */
function chainProgress(
  plans: DatePlan[],
  task: ProductionTask | null,
  total: number,
): { percent: number; steps: { name: string; percent: number }[] } {
  const names = task?.operations.length
    ? task.operations.map((op) => op.name)
    : plans[0]?.rework
      ? REWORK_STEPS.map((step) => WORK_LABELS[step] ?? step)
      : [plans[0]?.operationName ?? 'Виконано'];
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
  const passed = names.map(() => 0);
  let seenQty = 0;
  for (const plan of latest.values()) {
    const qty = plan.completed ? (plan.actualQuantity ?? plan.quantity ?? 0) : (plan.quantity ?? 0);
    seenQty += qty;
    const behind = stepOf(plan) + (plan.completed ? 1 : 0);
    for (let i = 0; i < behind && i < passed.length; i++) passed[i] += qty;
  }
  const hidden = Math.max(0, total - seenQty);
  const share = (qty: number) => (total > 0 ? Math.min(100, Math.round((qty / total) * 100)) : 0);
  const steps = names.map((name, i) => ({ name, percent: share(passed[i] + hidden) }));
  const percent = steps.length ? Math.round(steps.reduce((sum, step) => sum + step.percent, 0) / steps.length) : 0;
  return { percent, steps };
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.min(100, (part / total) * 100) : 0;
}
