import { useMemo } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Grid,
  Group,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import {
  IconArrowRight,
  IconCalendarCheck,
  IconCircleCheck,
  IconCpu,
  IconMoodSmile,
  IconPlayerPlay,
  IconTruck,
  IconUsersGroup,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import { boardsApi, keys, ordersApi, plansApi, shiftsApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { StatCard } from '../components/common';
import { EmptyState, Section } from '../components/Section';
import { PlanOverview } from '../components/PlanOverview';
import { Shipments } from '../components/Shipments';
import { ShiftCard } from '../components/ShiftCard';
import { TaskCard } from '../components/TaskCard';
import { TaskList } from '../components/TaskList';
import { formatNumber, formatTime, today } from '../lib/format';
import { useNewTaskAlert } from '../lib/useNewTaskAlert';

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
  const { isAdmin, isWorker } = useAuth();
  const [view, setView] = useLocalStorage<'admin' | 'worker'>({ key: 'fcat.home-view', defaultValue: 'admin' });

  // Someone who is both admin and worker chooses which home to see.
  if (isAdmin && isWorker) {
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
        {view === 'admin' ? <AdminHome /> : <WorkerHome />}
      </Stack>
    );
  }
  return isAdmin ? <AdminHome /> : <WorkerHome />;
}

/* ───────────────────────────── worker ───────────────────────────── */

function WorkerHome() {
  const { hasRole } = useAuth();
  const date = today();

  const todayPlans = useQuery({ queryKey: keys.plans('date', date), queryFn: () => plansApi.list({ date }) });
  const myActive = useQuery({ queryKey: keys.plans('my-active'), queryFn: plansApi.myActive });
  const myDone = useQuery({ queryKey: keys.plans('my-completed', date), queryFn: () => plansApi.myCompleted(date) });

  const available = useMemo(
    () => (todayPlans.data ?? []).filter((plan) => !plan.started && !plan.completed),
    [todayPlans.data],
  );
  useNewTaskAlert(todayPlans.data ? available : undefined);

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

      <Section title="Доступні завдання" count={todayPlans.data ? available.length : undefined}>
        {todayPlans.isLoading ? (
          <Skeleton height={220} radius="lg" />
        ) : available.length ? (
          <TaskList plans={available} canTake />
        ) : (
          <EmptyState
            icon={<IconMoodSmile size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
            text="Вільних завдань зараз немає. Ми повідомимо, щойно з'являться нові."
          />
        )}
      </Section>

      {hasRole('WAREHOUSE_KEEPER') && (
        <Section title="Посилки до відправки">
          <Shipments />
        </Section>
      )}
    </Stack>
  );
}

/* ───────────────────────────── admin ───────────────────────────── */

function AdminHome() {
  const date = today();
  const plans = useQuery({ queryKey: keys.plans('date', date), queryFn: () => plansApi.list({ date }) });
  const summary = useQuery({ queryKey: keys.boxes('today-summary'), queryFn: boardsApi.todaySummary });
  const shifts = useQuery({ queryKey: keys.shifts('active-all'), queryFn: shiftsApi.activeAll });
  const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });

  const list = plans.data ?? [];
  const total = list.length;
  const inWork = list.filter((p) => p.started && !p.completed).length;
  const waiting = list.filter((p) => !p.started && !p.completed).length;
  const done = list.filter((p) => p.completed).length;
  const flashed = (summary.data ?? []).reduce((sum, row) => sum + Number(row.quantity), 0);
  const toShip = (reworks.data ?? []).filter((r) => r.status === 'AWAITING_SHIPMENT').length;

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <Greeting subtitle="огляд виробництва" />
        <Button component={Link} to="/admin/plans" variant="light" rightSection={<IconArrowRight size={16} />}>
          Керувати планом
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 2, md: 3, xl: 5 }}>
        <StatCard
          label="Завдань сьогодні"
          value={plans.isLoading ? '…' : total}
          hint={`очікує ${waiting} · виконано ${done}`}
          icon={<IconCalendarCheck size={24} />}
        />
        <StatCard label="В роботі" value={plans.isLoading ? '…' : inWork} icon={<IconPlayerPlay size={24} />} color="blue" />
        <StatCard
          label="Прошито плат"
          value={summary.isLoading ? '…' : formatNumber(flashed)}
          hint="за сьогодні"
          icon={<IconCpu size={24} />}
          color="violet"
        />
        <StatCard
          label="На зміні"
          value={shifts.isLoading ? '…' : shifts.data?.length ?? 0}
          hint="працівників"
          icon={<IconUsersGroup size={24} />}
          color="teal"
        />
        <StatCard
          label="До відправки"
          value={reworks.isLoading ? '…' : toShip}
          hint="посилок"
          icon={<IconTruck size={24} />}
          color="pink"
        />
      </SimpleGrid>

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Section title="План на сьогодні">
            {plans.isLoading ? (
              <Skeleton height={240} radius="lg" />
            ) : total ? (
              <PlanOverview plans={list} />
            ) : (
              <EmptyState
                icon={<IconCalendarCheck size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
                text="На сьогодні завдань не заплановано"
              />
            )}
          </Section>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="lg">
            <Card withBorder padding="md">
              <Title order={5} mb="sm">
                Хто на зміні
              </Title>
              {shifts.data?.length ? (
                <Stack gap={6}>
                  {shifts.data.map((shift) => (
                    <Group key={shift.id} justify="space-between" wrap="nowrap">
                      <Text size="sm" lineClamp={1}>
                        {shift.userName}
                      </Text>
                      <Badge variant="light" color="teal" tt="none">
                        з {formatTime(shift.startedAt)}
                      </Badge>
                    </Group>
                  ))}
                </Stack>
              ) : (
                <Text c="dimmed" size="sm">
                  {shifts.isLoading ? 'Завантаження…' : 'Ніхто не на зміні'}
                </Text>
              )}
            </Card>

            <Card withBorder padding="md">
              <Title order={5} mb="sm">
                Прошиті плати за сьогодні
              </Title>
              {summary.data?.length ? (
                <Table verticalSpacing={6}>
                  <Table.Tbody>
                    {summary.data.map((row) => (
                      <Table.Tr key={`${row.name}-${row.firmware}`}>
                        <Table.Td>
                          <Text size="sm">{row.name}</Text>
                          <Text size="xs" c="dimmed">
                            {row.firmware}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(Number(row.quantity))}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              ) : (
                <Text c="dimmed" size="sm">
                  {summary.isLoading ? 'Завантаження…' : 'Сьогодні ще нічого не прошито'}
                </Text>
              )}
            </Card>

            <Card withBorder padding="md">
              <Title order={5} mb="sm">
                Очікують відправки
              </Title>
              <Shipments />
            </Card>
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
