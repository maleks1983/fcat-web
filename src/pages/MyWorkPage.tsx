import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import {
  IconChevronLeft,
  IconChevronRight,
  IconClipboardCheck,
  IconClockHour4,
  IconMoodEmpty,
  IconTargetArrow,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import { journalApi, keys, plansApi, productionWorkApi, shiftsApi } from '../api/endpoints';
import type { OperationCompletion } from '../api/types';
import { PageHeader, StatCard } from '../components/common';
import { ShiftCard } from '../components/ShiftCard';
import { TaskCard } from '../components/TaskCard';
import { TaskList } from '../components/TaskList';
import { formatDuration, formatNumber, today } from '../lib/format';
import { workLabel } from '../lib/labels';
import { WORK_KINDS, type WorkKind } from '../lib/workKind';
import { EmptyState, Section } from '../components/Section';

export default function MyWorkPage() {
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));

  const active = useQuery({ queryKey: keys.plans('my-active'), queryFn: plansApi.myActive });
  const completed = useQuery({
    queryKey: keys.plans('my-completed', date),
    queryFn: () => plansApi.myCompleted(date),
  });

  const from = dayjs(`${month}-01`);
  const completion = useQuery({
    queryKey: keys.journal('my', month),
    queryFn: () =>
      journalApi.myCompletion(from.format('YYYY-MM-DD'), from.endOf('month').format('YYYY-MM-DD')),
  });
  const production = useQuery({
    queryKey: keys.journal('my-production', month),
    queryFn: () =>
      productionWorkApi.myCompletion(from.format('YYYY-MM-DD'), from.endOf('month').format('YYYY-MM-DD')),
  });
  const workedSeconds = useQuery({
    queryKey: keys.shifts('my-monthly-total', month),
    queryFn: () => shiftsApi.myMonthlyTotal(month),
  });

  // Rework and production together: the whole shift's work by the norms.
  const normative = [...(completion.data ?? []), ...(production.data ?? [])].reduce(
    (sum, row) => sum + Number(row.normativeSeconds),
    0,
  );
  const worked = Number(workedSeconds.data ?? 0);
  const efficiency = worked > 0 ? Math.round((normative / worked) * 100) : null;

  return (
    <Stack gap="xl">
      <PageHeader title="Моя робота" description="Завдання, виконана робота і робочий час" />

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <ShiftCard />
      </SimpleGrid>

      <Section title="В роботі" count={active.data?.length}>
        {active.isLoading ? (
          <Skeleton height={160} radius="lg" />
        ) : active.data?.length ? (
          <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
            {active.data.map((plan) => (
              <TaskCard key={plan.id} plan={plan} mode="active" />
            ))}
          </SimpleGrid>
        ) : (
          <EmptyState
            icon={<IconMoodEmpty size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
            text="Немає завдань у роботі"
          />
        )}
      </Section>

      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap">
          <Title order={4}>Місяць</Title>
          <Group gap={4} wrap="nowrap">
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => setMonth(dayjs(`${month}-01`).subtract(1, 'month').format('YYYY-MM'))}
              aria-label="Попередній місяць"
            >
              <IconChevronLeft size={16} />
            </ActionIcon>
            <Text fw={600} w={140} ta="center" tt="capitalize">
              {from.format('MMMM YYYY')}
            </Text>
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => setMonth(dayjs(`${month}-01`).add(1, 'month').format('YYYY-MM'))}
              disabled={month >= dayjs().format('YYYY-MM')}
              aria-label="Наступний місяць"
            >
              <IconChevronRight size={16} />
            </ActionIcon>
          </Group>
        </Group>
        <SimpleGrid cols={{ base: 1, xs: 3 }}>
          <StatCard
            label="Відпрацьовано"
            value={workedSeconds.isLoading ? '…' : formatDuration(worked)}
            icon={<IconClockHour4 size={24} />}
            color="teal"
          />
          <StatCard
            label="За нормативом"
            value={completion.isLoading || production.isLoading ? '…' : formatDuration(normative)}
            icon={<IconClipboardCheck size={24} />}
          />
          <StatCard
            label="Виконання норми"
            value={efficiency === null ? '—' : `${efficiency}%`}
            icon={<IconTargetArrow size={24} />}
            color={efficiency !== null && efficiency >= 100 ? 'green' : 'orange'}
          />
        </SimpleGrid>
        {efficiency !== null && (
          <Progress
            value={Math.min(efficiency, 100)}
            color={efficiency >= 100 ? 'green' : 'orange'}
            size="sm"
            radius="xl"
          />
        )}
        {(production.data?.length ?? 0) > 0 && (
          <CompletionTable kind="production" rows={production.data!} />
        )}
        {(completion.data?.length ?? 0) > 0 && (
          <CompletionTable kind="rework" rows={completion.data!} />
        )}
      </Stack>

      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap">
          <Group gap="xs">
            <Title order={4}>Виконано</Title>
          </Group>
          <Group gap={4} wrap="nowrap">
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => setDate(dayjs(date).subtract(1, 'day').format('YYYY-MM-DD'))}
              aria-label="Попередній день"
            >
              <IconChevronLeft size={16} />
            </ActionIcon>
            <DateInput
              value={dayjs(date).toDate()}
              onChange={(value) => value && setDate(dayjs(value).format('YYYY-MM-DD'))}
              valueFormat="DD.MM.YYYY"
              maxDate={new Date()}
              w={130}
            />
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => setDate(dayjs(date).add(1, 'day').format('YYYY-MM-DD'))}
              disabled={date >= today()}
              aria-label="Наступний день"
            >
              <IconChevronRight size={16} />
            </ActionIcon>
          </Group>
        </Group>
        {completed.isLoading ? (
          <Skeleton height={120} radius="lg" />
        ) : completed.data?.length ? (
          <TaskList plans={completed.data} canTake={false} />
        ) : (
          <EmptyState
            icon={<IconClipboardCheck size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
            text="За цей день виконаних завдань немає"
          />
        )}
      </Stack>
    </Stack>
  );
}

/** One kind of work of the month: each operation with its quantity and normative time. */
function CompletionTable({ kind, rows }: { kind: WorkKind; rows: OperationCompletion[] }) {
  const total = rows.reduce((sum, row) => sum + Number(row.normativeSeconds), 0);
  const look = WORK_KINDS[kind];
  return (
    <Card withBorder padding={0} style={{ borderLeft: `5px solid var(--mantine-color-${look.color}-filled)` }}>
      <Group justify="space-between" px="md" py="xs" bg={`var(--mantine-color-${look.color}-light)`}>
        <Group gap={8} c={`var(--mantine-color-${look.color}-light-color)`}>
          {look.icon(18)}
          <Text fw={700} size="sm">
            {look.label}
          </Text>
        </Group>
        <Text fw={600} size="sm">
          {formatDuration(total)}
        </Text>
      </Group>
      <Table verticalSpacing="xs" horizontalSpacing="md" className="fit-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Робота</Table.Th>
            <Table.Th ta="right">Кількість</Table.Th>
            <Table.Th ta="right">Норматив</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => (
            <Table.Tr key={row.operationStatus}>
              <Table.Td>{workLabel(row.operationStatus)}</Table.Td>
              <Table.Td ta="right">{formatNumber(Number(row.quantity), 1)}</Table.Td>
              <Table.Td ta="right">{formatDuration(row.normativeSeconds)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Card>
  );
}
