import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Modal,
  ScrollArea,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import {
  IconArrowRight,
  IconCalendarCheck,
  IconCircleCheck,
  IconCpu,
  IconLock,
  IconMoodSmile,
  IconPlayerPlay,
  IconSearch,
  IconTruck,
  IconUsersGroup, IconAlarm } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { boardsApi, keys, ordersApi, plansApi, productionTasksApi, shiftsApi } from '../api/endpoints';
import { useAuth } from '../auth/auth';
import { StatCard } from '../components/common';
import { EmptyState, Section } from '../components/Section';
import { PlanOverview } from '../components/PlanOverview';
import { countGroups } from '../lib/planGroups';
import { isOverdue } from '../lib/priority';
import { Shipments } from '../components/Shipments';
import { FlashedToday } from '../components/FlashedToday';
import { ShiftCard } from '../components/ShiftCard';
import { TaskCard } from '../components/TaskCard';
import { TaskList } from '../components/TaskList';
import { ProductionQueue } from '../components/ProductionQueue';
import { formatNumber, formatTime, today } from '../lib/format';
import { useNewTaskAlert } from '../lib/useNewTaskAlert';
import { workLabel } from '../lib/labels';
import type { WorkKind } from '../lib/workKind';
import type { DatePlan, ProductionTask, WorkShift } from '../api/types';

/** Parcels or production tasks shown on the home page; the rest are on the tasks page. */
const HOME_GROUPS = 5;

function greeting(): string {
  const hour = dayjs().hour();
  if (hour < 5) return 'Доброї ночі';
  if (hour < 12) return 'Доброго ранку';
  if (hour < 18) return 'Доброго дня';
  return 'Доброго вечора';
}

function Greeting({ subtitle }: { subtitle?: string }) {
  const { user } = useAuth();
  const firstName = user?.fullName.split(' ')[1] ?? user?.fullName;
  return (
    <Stack gap={2}>
      <Title order={2} fz={{ base: 22, sm: 28 }}>
        {greeting()}, {firstName}!
      </Title>
      <Text c="dimmed">
        <Text span tt="capitalize">
          {dayjs().format('dddd, D MMMM')}
        </Text>
        {subtitle ? ` · ${subtitle}` : ''}
      </Text>
    </Stack>
  );
}

export default function HomePage() {
  const { isAdmin, isManager, isWorker } = useAuth();
  // The manager sees the same overview as the admin, but only to look at: no links to other pages.
  const overview = isAdmin || isManager;
  const readOnly = !isAdmin;
  const [view, setView] = useLocalStorage<'admin' | 'worker'>({ key: 'fcat.home-view', defaultValue: 'admin' });

  // Someone who is both admin and worker chooses which home to see.
  if (overview && isWorker) {
    return (
      <Stack gap="lg">
        <SegmentedControl
          value={view}
          onChange={(value) => setView(value as 'admin' | 'worker')}
          data={[
            { value: 'admin', label: 'Огляд виробництва' },
            { value: 'worker', label: 'Моя зміна' },
          ]}
          style={{ alignSelf: 'flex-start' }}
        />
        {view === 'admin' ? <AdminHome readOnly={readOnly} /> : <WorkerHome />}
      </Stack>
    );
  }
  return overview ? <AdminHome readOnly={readOnly} /> : <WorkerHome />;
}

/* ───────────────────────────── worker ───────────────────────────── */

function WorkerHome() {
  const { hasRole } = useAuth();
  const date = today();

  const todayPlans = useQuery({ queryKey: keys.plans('date', date), queryFn: () => plansApi.list({ date }) });
  const dayPlans = useQuery({ queryKey: keys.plans('day', date), queryFn: () => plansApi.list({ day: date }) });
  const myActive = useQuery({ queryKey: keys.plans('my-active'), queryFn: plansApi.myActive });
  const myDone = useQuery({ queryKey: keys.plans('my-completed', date), queryFn: () => plansApi.myCompleted(date) });

  const available = useMemo(
    () => (todayPlans.data ?? []).filter((plan) => !plan.started && !plan.completed),
    [todayPlans.data],
  );
  const availableProduction = available.filter((plan) => !plan.rework);
  const availableRework = available.filter((plan) => plan.rework);
  // A worker does one task at a time: other tasks stay hidden until the current one is closed.
  const busy = (myActive.data?.length ?? 0) > 0;
  useNewTaskAlert(todayPlans.data ? available : undefined, !busy && !myActive.isLoading);

  const doneQty = (myDone.data ?? []).reduce((sum, p) => sum + (p.actualQuantity ?? p.quantity ?? 0), 0);

  return (
    <Stack gap="xl">
      <Greeting />

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <ShiftCard />
        <Card withBorder radius="lg" padding="md" component={Link} to="/my-work">
          <Group justify="space-between" wrap="nowrap" h="100%">
            <Group gap="md" wrap="nowrap">
              <IconCircleCheck size={40} stroke={1.4} color="var(--mantine-color-teal-6)" />
              <Stack gap={0}>
                <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                  Виконано сьогодні
                </Text>
                <Text fz={22} fw={800}>
                  {myDone.isLoading ? '…' : `${myDone.data?.length ?? 0} завд. · ${formatNumber(doneQty)} шт`}
                </Text>
              </Stack>
            </Group>
            <IconArrowRight size={18} color="var(--mantine-color-dimmed)" />
          </Group>
        </Card>
      </SimpleGrid>

      {(myActive.isLoading || (myActive.data?.length ?? 0) > 0) && (
        <Section title="Мої завдання в роботі" count={myActive.data?.length}>
          {myActive.isLoading ? (
            <Skeleton height={160} radius="lg" />
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
              {myActive.data!.map((plan) => (
                <TaskCard key={plan.id} plan={plan} mode="active" />
              ))}
            </SimpleGrid>
          )}
        </Section>
      )}

      {busy ? (
        <Card withBorder radius="lg" padding="lg">
          <Group gap="md" wrap="nowrap">
            <IconLock size={32} stroke={1.4} color="var(--mantine-color-dimmed)" style={{ flex: 'none' }} />
            <Stack gap={2}>
              <Text fw={600}>Спочатку завершіть поточне завдання</Text>
              <Text size="sm" c="dimmed">
                Нові завдання з'являться тут, щойно ви натиснете «Готово» або передасте завдання.
              </Text>
            </Stack>
          </Group>
        </Card>
      ) : (
      todayPlans.isLoading || myActive.isLoading ? (
        <Section title="Доступні завдання">
          <Skeleton height={220} radius="lg" />
        </Section>
      ) : available.length ? (
        <>
          {availableProduction.length > 0 && (
            <Section kind="production" collapseKey="home.worker.production" title="Основне виробництво: доступні завдання" count={availableProduction.length}>
              <ProductionQueue plans={availableProduction} rangePlans={dayPlans.data} />
            </Section>
          )}
          {availableRework.length > 0 && (
            <Section kind="rework" collapseKey="home.worker.rework" title="Переробка: доступні завдання" count={availableRework.length}>
              <TaskList plans={availableRework} canTake />
            </Section>
          )}
        </>
      ) : (
        <Section title="Доступні завдання" count={0}>
          <EmptyState
            icon={<IconMoodSmile size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
            text="Вільних завдань зараз немає. Ми повідомимо, щойно з'являться нові."
          />
        </Section>
      )
      )}

      {hasRole('WAREHOUSE_KEEPER') && (
        <Section title="Посилки до відправки">
          <Shipments />
        </Section>
      )}
    </Stack>
  );
}

/* ───────────────────────────── admin ───────────────────────────── */

const SHIFT_PREVIEW = 8;

type ShiftRow = { id: number; name: string; startedAt: string | null; task: DatePlan | null };

/** Who is on shift, and what each one is doing. Stays short however many people are on shift. */
function OnShiftCard({ shifts, loading, plans }: { shifts?: WorkShift[]; loading: boolean; plans: DatePlan[] }) {
  const [opened, setOpened] = useState(false);

  const rows = useMemo<ShiftRow[]>(() => {
    // Tasks in progress, by the id of the worker. Older tasks have no id, only the name.
    const byUserId = new Map<string, DatePlan>();
    const byName = new Map<string, DatePlan>();
    for (const plan of plans) {
      if (!plan.started || plan.completed) continue;
      if (plan.startedByUserId) byUserId.set(plan.startedByUserId, plan);
      else if (plan.startedBy) byName.set(plan.startedBy, plan);
    }
    return (shifts ?? [])
      .map((shift) => ({
        id: shift.id,
        name: shift.userName ?? '—',
        startedAt: shift.startedAt,
        task: byUserId.get(shift.userId) ?? (shift.userName ? byName.get(shift.userName) : undefined) ?? null,
      }))
      // Free people first: they are the ones who may need a task.
      .sort((a, b) => Number(Boolean(a.task)) - Number(Boolean(b.task)) || a.name.localeCompare(b.name, 'uk'));
  }, [shifts, plans]);

  const busy = rows.filter((row) => row.task).length;

  return (
    <Card withBorder padding="md">
      <Group justify="space-between" mb="sm" wrap="nowrap">
        <Title order={5}>Хто на зміні</Title>
        {rows.length > 0 && (
          <Group gap={6} wrap="nowrap">
            <Badge variant="light" color="slate" tt="none">
              в роботі {busy}
            </Badge>
            <Badge variant="light" color="gray" tt="none">
              вільні {rows.length - busy}
            </Badge>
          </Group>
        )}
      </Group>
      {rows.length ? (
        <Stack gap={6}>
          {rows.slice(0, SHIFT_PREVIEW).map((row) => (
            <ShiftLine key={row.id} row={row} />
          ))}
          {rows.length > SHIFT_PREVIEW && (
            <Button variant="subtle" size="xs" onClick={() => setOpened(true)}>
              Показати всіх ({rows.length})
            </Button>
          )}
        </Stack>
      ) : (
        <Text c="dimmed" size="sm">
          {loading ? 'Завантаження…' : 'Ніхто не на зміні'}
        </Text>
      )}
      {opened && <ShiftListModal rows={rows} onClose={() => setOpened(false)} />}
    </Card>
  );
}

function ShiftLine({ row }: { row: ShiftRow }) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="xs">
      <Stack gap={0} style={{ minWidth: 0 }}>
        <Text size="sm" lineClamp={1}>
          {row.name}
        </Text>
        <Text size="xs" c={row.task ? undefined : 'dimmed'} lineClamp={1}>
          {row.task ? `${workLabel(row.task.status)} · ${row.task.productName ?? ''}` : 'без завдання'}
        </Text>
      </Stack>
      <Text size="xs" c="dimmed" style={{ flex: 'none' }}>
        з {formatTime(row.startedAt)}
      </Text>
    </Group>
  );
}

function ShiftListModal({ rows, onClose }: { rows: ShiftRow[]; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'busy' | 'free'>('all');
  const needle = query.trim().toLowerCase();
  const shown = rows.filter(
    (row) =>
      (filter === 'all' || (filter === 'busy') === Boolean(row.task)) &&
      (!needle || row.name.toLowerCase().includes(needle)),
  );

  return (
    <Modal opened onClose={onClose} title={`На зміні: ${rows.length}`} size="md">
      <Stack gap="sm">
        <TextInput
          placeholder="Пошук за прізвищем"
          leftSection={<IconSearch size={16} />}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          data-autofocus
        />
        <SegmentedControl
          fullWidth
          value={filter}
          onChange={(value) => setFilter(value as typeof filter)}
          data={[
            { value: 'all', label: `Усі ${rows.length}` },
            { value: 'busy', label: `В роботі ${rows.filter((r) => r.task).length}` },
            { value: 'free', label: `Вільні ${rows.filter((r) => !r.task).length}` },
          ]}
        />
        <ScrollArea.Autosize mah="60vh">
          <Stack gap={8} pr="sm">
            {shown.map((row) => (
              <ShiftLine key={row.id} row={row} />
            ))}
            {!shown.length && (
              <Text c="dimmed" size="sm" ta="center" py="md">
                Нікого не знайдено
              </Text>
            )}
          </Stack>
        </ScrollArea.Autosize>
      </Stack>
    </Modal>
  );
}

/** One process's tasks of the day on the admin home, with a link to its full page. */
function DayPlanSection({
  kind,
  title,
  to,
  plans,
  tasks,
  unit,
  day,
  loading,
  empty,
}: {
  kind: WorkKind;
  title: string;
  /** The full tasks page; absent → no links, and every group is shown here. */
  to?: string;
  plans: DatePlan[];
  tasks?: ProductionTask[];
  /** What a group is called in the counter: «завдань», «посилок». */
  unit: string;
  day: string;
  loading: boolean;
  empty: string;
}) {
  // Flasher box reports of the production boxes: their serial ranges show in each box row.
  const planIds = plans.filter((plan) => !plan.rework && plan.productionTaskId != null).map((plan) => plan.id);
  const boxes = useQuery({
    queryKey: keys.boxes('plans', planIds),
    queryFn: () => boardsApi.boxesOfPlans(planIds),
    enabled: planIds.length > 0,
  });
  return (
    <Section
      kind={kind}
      collapseKey={`home.day.${kind}`}
      title={title}
      count={loading ? undefined : `${countGroups(plans)} ${unit}`}
      action={
        to && (
          <Button component={Link} to={to} variant="subtle" size="xs" rightSection={<IconArrowRight size={14} />}>
            Усі завдання
          </Button>
        )
      }
    >
      {loading ? (
        <Skeleton height={160} radius="lg" />
      ) : plans.length ? (
        <PlanOverview plans={plans} day={day} tasks={tasks} boxes={boxes.data} limit={to ? HOME_GROUPS : undefined} moreLink={to} />
      ) : (
        <EmptyState icon={<IconCalendarCheck size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />} text={empty} />
      )}
    </Section>
  );
}

/** The production overview: the admin's home, and the manager's (readOnly: nothing leads elsewhere). */
function AdminHome({ readOnly = false }: { readOnly?: boolean }) {
  const link = (path: string) => (readOnly ? undefined : path);
  const date = today();
  // Every task of the day in any state (the worker queue ?date= hides taken ones).
  const plans = useQuery({ queryKey: keys.plans('day', date), queryFn: () => plansApi.list({ day: date }) });
  const summary = useQuery({ queryKey: keys.boxes('today-summary'), queryFn: boardsApi.todaySummary });
  const shifts = useQuery({ queryKey: keys.shifts('active-all'), queryFn: shiftsApi.activeAll });
  const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });

  const list = plans.data ?? [];
  const taskIds = [...new Set(list.map((plan) => plan.productionTaskId).filter((id): id is number => id != null))];
  const tasks = useQuery({
    queryKey: ['production-tasks', taskIds],
    queryFn: () => productionTasksApi.list(taskIds),
    enabled: taskIds.length > 0,
  });
  const production = list.filter((p) => !p.rework);
  const rework = list.filter((p) => p.rework);
  const inWork = list.filter((p) => p.started && !p.completed).length;
  const waiting = list.filter((p) => !p.started && !p.completed).length;
  const done = list.filter((p) => p.completed).length;
  const flashed = (summary.data ?? []).reduce((sum, row) => sum + Number(row.quantity), 0);
  const toShip = (reworks.data ?? []).filter((r) => r.status === 'AWAITING_SHIPMENT').length;
  // Tasks and parcels with work left whose deadline has passed.
  const overdue = countGroups(list.filter((p) => !p.completed && isOverdue(p.dueDate)));

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <Greeting subtitle="огляд виробництва" />
      </Group>

      <SimpleGrid cols={{ base: 2, md: 3, xl: 6 }}>
        <StatCard
          label="Завдань сьогодні"
          value={plans.isLoading ? '…' : countGroups(list)}
          hint={`основне вир-во ${countGroups(production)} · посилок ${countGroups(rework)}`}
          icon={<IconCalendarCheck size={24} />}
        />
        <StatCard label="В роботі" value={plans.isLoading ? '…' : inWork} hint={`коробок · очікує ${waiting} · готово ${done}`} icon={<IconPlayerPlay size={24} />} color="slate" />
        <StatCard
          label="Прошито плат"
          to={link('/production/work')}
          value={summary.isLoading ? '…' : formatNumber(flashed)}
          hint="за сьогодні"
          icon={<IconCpu size={24} />}
          color="violet"
        />
        <StatCard
          label="На зміні"
          to={link('/work-log')}
          value={shifts.isLoading ? '…' : shifts.data?.length ?? 0}
          hint="працівників"
          icon={<IconUsersGroup size={24} />}
          color="teal"
        />
        <StatCard
          label="Прострочено"
          value={plans.isLoading ? '…' : overdue}
          hint="завдань і посилок"
          icon={<IconAlarm size={24} />}
          color={overdue > 0 ? 'red' : 'gray'}
        />
        <StatCard
          label="До відправки"
          to={link('/warehouse')}
          value={reworks.isLoading ? '…' : toShip}
          hint="посилок"
          icon={<IconTruck size={24} />}
          color="pink"
        />
      </SimpleGrid>

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="lg">
            <DayPlanSection
              kind="production"
              title="Основне виробництво: завдання на сьогодні"
              to={link('/production/plans')}
              plans={production}
              tasks={tasks.data}
              unit="завд."
              day={date}
              loading={plans.isLoading}
              empty="На сьогодні завдань основного виробництва немає"
            />
            <DayPlanSection
              kind="rework"
              title="Переробка: завдання на сьогодні"
              to={link('/customization/plans')}
              plans={rework}
              tasks={tasks.data}
              unit="посил."
              day={date}
              loading={plans.isLoading}
              empty="На сьогодні завдань переробки немає"
            />
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="lg">
            {!readOnly && <ShiftCard />}

            <OnShiftCard shifts={shifts.data} loading={shifts.isLoading} plans={list} />

            <FlashedToday links={!readOnly} />

            <Card withBorder padding="md">
              <Title order={5} mb="sm">
                Очікують відправки
              </Title>
              <Shipments links={!readOnly} />
            </Card>
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
