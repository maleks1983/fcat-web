import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Chip,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconBox, IconPlayerPlay, IconSearch, IconTruckDelivery } from '@tabler/icons-react';
import { plansApi, keys } from '../api/endpoints';
import type { DatePlan } from '../api/types';
import { WorkBadge } from './common';
import { byUrgency } from '../lib/priority';
import { DueBadge, PriorityBadge } from './Deadline';
import { Comment } from './Comment';
import { WORK_LABELS, workLabel } from '../lib/labels';
import { matchesSearch } from '../lib/format';
import { useAction } from '../lib/mutations';
import { rangeMatches, useBoxRanges } from '../lib/useBoxRanges';
import classes from './TaskList.module.css';

const PAGE = 10;
const WORK_ORDER = Object.keys(WORK_LABELS);

/**
 * Tasks a worker can take, as compact rows: filter by kind of work, search, and "show more",
 * so that 20 or 100 tasks stay a short, scannable list instead of a wall of cards.
 */
export function TaskList({ plans, canTake, rangePlans = plans }: { plans: DatePlan[]; canTake: boolean; rangePlans?: DatePlan[] }) {
  const [work, setWork] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const plan of plans) result.set(plan.status ?? '', (result.get(plan.status ?? '') ?? 0) + 1);
    return [...result.entries()].sort(
      ([a], [b]) => indexOf(a) - indexOf(b),
    );
  }, [plans]);

  const ranges = useBoxRanges(rangePlans);

  const filtered = useMemo(
    () =>
      plans
        .filter((plan) => work === 'all' || plan.status === work)
        .filter(
          (plan) =>
            matchesSearch(search, plan.productName, plan.trackingNumberIn, plan.boxId, plan.comment, workLabel(plan.status)) ||
            (plan.boxId != null && rangeMatches(ranges.get(plan.boxId), search)),
        )
        // Urgent work and the nearest deadline first; otherwise the order stays as it came.
        .sort(byUrgency),
    [plans, work, search, ranges],
  );

  const visible = filtered.slice(0, limit);

  return (
    <Stack gap="sm">
      {(counts.length > 1 || plans.length > PAGE) && (
        <Group gap="sm" wrap="wrap" align="center">
          {counts.length > 1 && (
            <ScrollArea type="never" style={{ maxWidth: '100%' }}>
              <Chip.Group
                value={work}
                onChange={(value) => {
                  setWork(value as string);
                  setLimit(PAGE);
                }}
              >
                <Group gap={6} wrap="nowrap">
                  <Chip value="all" size="sm" variant="light">
                    Усі <Text span c="dimmed" size="xs" ml={4}>{plans.length}</Text>
                  </Chip>
                  {counts.map(([status, count]) => (
                    <Chip key={status} value={status} size="sm" variant="light">
                      {workLabel(status)} <Text span c="dimmed" size="xs" ml={4}>{count}</Text>
                    </Chip>
                  ))}
                </Group>
              </Chip.Group>
            </ScrollArea>
          )}
          {plans.length > PAGE && (
            <TextInput
              size="sm"
              leftSection={<IconSearch size={14} />}
              placeholder="Продукт, коробка, серійний №, ТТН"
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setLimit(PAGE);
              }}
              style={{ flex: 1, minWidth: 180, maxWidth: 300 }}
            />
          )}
        </Group>
      )}

      <Paper withBorder radius="lg" className={classes.list}>
        {visible.length === 0 ? (
          <Text c="dimmed" size="sm" ta="center" py="lg">
            Нічого не знайдено
          </Text>
        ) : (
          visible.map((plan) => <TaskRow key={plan.id} plan={plan} canTake={canTake} range={plan.boxId != null ? ranges.get(plan.boxId) : undefined} />)
        )}
      </Paper>

      {filtered.length > limit && (
        <Button variant="subtle" onClick={() => setLimit((value) => value + PAGE * 2)}>
          Показати ще ({filtered.length - limit})
        </Button>
      )}
    </Stack>
  );
}

function indexOf(status: string): number {
  const index = WORK_ORDER.indexOf(status);
  return index < 0 ? 99 : index;
}

function TaskRow({ plan, canTake, range }: { plan: DatePlan; canTake: boolean; range?: string }) {
  const start = useAction((id: number) => plansApi.start(id), {
    invalidate: [['plans'], ['journal'], keys.orders],
    success: 'Завдання взято в роботу',
  });

  return (
    <div className={classes.row}>
      <div className={classes.main}>
        <Group gap={6} wrap="wrap" mb={2}>
          {plan.operationName && !plan.status ? (
            <Badge size="sm" variant="light" color="slate" tt="none">
              {plan.operationName}
            </Badge>
          ) : (
            <WorkBadge status={plan.status} />
          )}
          {plan.rework && (
            <Badge size="sm" color="orange" variant="outline" tt="none" leftSection={<IconTruckDelivery size={11} />}>
              №{plan.trackingNumberIn ?? plan.orderRequestId}
            </Badge>
          )}
          {plan.boxId && (
            <Badge size="sm" color="gray" variant="outline" tt="none" leftSection={<IconBox size={11} />}>
              ID коробки: {plan.boxId}
            </Badge>
          )}
          {!plan.completed && <PriorityBadge priority={plan.priority} size="xs" />}
          <DueBadge dueDate={plan.dueDate} done={Boolean(plan.completed)} size="xs" />
          {plan.reservedByUserId && (
            <Badge size="sm" color="green" variant="light" tt="none">
              мій резерв
            </Badge>
          )}
          {plan.status === 'AWAITING_TESTING' && plan.middlePositionTest && (
            <Badge size="sm" color="orange" variant="light" tt="none">
              сер. положення
            </Badge>
          )}
        </Group>
        <Text fw={600} lh={1.3} className={classes.name}>
          {plan.productName ?? 'Без продукту'}
        </Text>
        {plan.boxId != null && (
          <Text fz="sm" fw={600} lh={1.3} title="Діапазон плат у коробці">
            Діапазон:{' '}
            <Text span ff={range ? 'monospace' : undefined} fw={range ? 700 : 500} c={range ? undefined : 'dimmed'}>
              {range ?? 'ще не присвоєно'}
            </Text>
          </Text>
        )}
        {plan.comment && (
          <Box mt={4}>
            <Comment text={plan.comment} />
          </Box>
        )}
      </div>
      <div className={classes.qty}>
        <Text fw={800} fz={22} lh={1}>
          {plan.quantity ?? 0}
        </Text>
        <Text size="xs" c="dimmed">
          шт
        </Text>
      </div>
      {canTake && (
        <Button
          className={classes.take}
          leftSection={<IconPlayerPlay size={16} />}
          loading={start.pending}
          onClick={() => start.run(plan.id).catch(() => undefined)}
        >
          Взяти
        </Button>
      )}
    </div>
  );
}
