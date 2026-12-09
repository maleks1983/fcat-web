import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Group, Progress, SegmentedControl, SimpleGrid, Skeleton, Stack, Table, Text, Title } from '@mantine/core';
import { DateInput, DatePickerInput, MonthPickerInput } from '@mantine/dates';
import { IconCalendar, IconCpu, IconUsersGroup } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { productionWorkApi } from '../api/endpoints';
import { Report } from './worklog/CompletionReport';
import type { FlashingWork } from '../api/types';
import { PageHeader, StatCard } from '../components/common';
import { EmptyState } from '../components/Section';
import { formatDate, formatNumber, today } from '../lib/format';

type Period = 'today' | 'week' | 'month' | 'custom';
type Kind = 'PRODUCTION' | 'REWORK' | 'all';

const KIND_LABELS: Record<string, string> = { PRODUCTION: 'Продакшн', REWORK: 'Переробка', TEST: 'Тест' };

function periodRange(period: Period, custom: [string | null, string | null]): [string, string] | null {
  const day = today();
  if (period === 'today') return [day, day];
  if (period === 'week') return [dayjs(day).subtract(6, 'day').format('YYYY-MM-DD'), day];
  if (period === 'month') return [dayjs(day).startOf('month').format('YYYY-MM-DD'), day];
  return custom[0] && custom[1] ? [custom[0], custom[1]] : null;
}

/** Totals of the rows by a key, biggest first. */
function totals(rows: FlashingWork[], key: (row: FlashingWork) => string) {
  const map = new Map<string, number>();
  for (const row of rows) map.set(key(row), (map.get(key(row)) ?? 0) + row.boards);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

type Tab = 'norms' | 'flashing';

const NO_SHIFTS = new Map<string, number>();

/**
 * Work done in production, counted like the rework work journal: completed boxes of production
 * tasks per worker and operation by the norms; and the boards flashed, from the flashers' records.
 */
export default function ProductionWorkPage() {
  const [tab, setTab] = useState<Tab>('norms');
  return (
    <Stack gap="lg">
      <PageHeader
        title="Виконана робота"
        description="Робота у продакшні: операції завдань за нормативом, як у журналі роботи переробок, і прошиті плати"
      />
      <SegmentedControl
        value={tab}
        onChange={(value) => setTab(value as Tab)}
        data={[
          { value: 'norms', label: 'Норматив' },
          { value: 'flashing', label: 'Прошиті плати' },
        ]}
        style={{ alignSelf: 'flex-start' }}
      />
      {tab === 'norms' ? <NormsTab /> : <FlashingTab />}
    </Stack>
  );
}

/** Completed production boxes per worker and operation, for a day and its month. */
function NormsTab() {
  const [day, setDay] = useState(today());
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const monthStart = dayjs(`${month}-01`);
  const monthFrom = monthStart.format('YYYY-MM-DD');
  const monthTo = monthStart.endOf('month').format('YYYY-MM-DD');
  const daily = useQuery({
    queryKey: ['production-work', 'completion', day, day],
    queryFn: () => productionWorkApi.completion(day, day),
  });
  const monthly = useQuery({
    queryKey: ['production-work', 'completion', monthFrom, monthTo],
    queryFn: () => productionWorkApi.completion(monthFrom, monthTo),
  });
  const [worker, setWorker] = useState<string | null>(null);

  return (
    <Stack gap="lg">
      <Group gap="md" align="flex-end" wrap="wrap">
        <DateInput
          label="День"
          value={dayjs(day).toDate()}
          onChange={(value) => value && setDay(dayjs(value).format('YYYY-MM-DD'))}
          valueFormat="dd, DD MMM YYYY"
          w={180}
        />
        <MonthPickerInput
          label="Місяць"
          value={monthStart.toDate()}
          onChange={(value) => value && setMonth(dayjs(value).format('YYYY-MM'))}
          valueFormat="MMMM YYYY"
          w={170}
          styles={{ input: { textTransform: 'capitalize' } }}
        />
      </Group>
      <Report
        title={`За день: ${formatDate(day)}`}
        rows={daily.data}
        loading={daily.isLoading}
        worker={worker}
        worked={NO_SHIFTS}
        onWorker={(name) => setWorker(worker === name ? null : name)}
      />
      <Report
        title={`За місяць: ${monthStart.format('MMMM YYYY').replace(/^./, (c) => c.toUpperCase())}`}
        rows={monthly.data}
        loading={monthly.isLoading}
        worker={worker}
        worked={NO_SHIFTS}
        onWorker={(name) => setWorker(worker === name ? null : name)}
      />
    </Stack>
  );
}

/** Boards flashed, per worker, per day and per firmware, over a chosen period. */
function FlashingTab() {
  const [period, setPeriod] = useState<Period>('today');
  const [custom, setCustom] = useState<[string | null, string | null]>([null, null]);
  const [kind, setKind] = useState<Kind>('PRODUCTION');
  const range = periodRange(period, custom);

  const work = useQuery({
    queryKey: ['production-work', 'flashing', range?.[0], range?.[1]],
    queryFn: () => productionWorkApi.flashing(range![0], range![1]),
    enabled: Boolean(range),
  });

  const rows = useMemo(
    () => (work.data ?? []).filter((row) => kind === 'all' || row.registrationType === kind),
    [work.data, kind],
  );
  const total = rows.reduce((sum, row) => sum + row.boards, 0);
  const byWorker = totals(rows, (row) => row.userName || '—');
  const byDay = totals(rows, (row) => row.day).sort((a, b) => b[0].localeCompare(a[0]));
  const byFirmware = totals(rows, (row) => row.firmwareName || '—');
  const days = byDay.length;

  return (
    <Stack gap="lg">
      <Group gap="sm" wrap="wrap">
        <SegmentedControl
          value={period}
          onChange={(value) => setPeriod(value as Period)}
          data={[
            { value: 'today', label: 'Сьогодні' },
            { value: 'week', label: '7 днів' },
            { value: 'month', label: 'Цей місяць' },
            { value: 'custom', label: 'Період' },
          ]}
        />
        {period === 'custom' && (
          <DatePickerInput
            type="range"
            placeholder="Оберіть дати"
            valueFormat="DD.MM.YYYY"
            leftSection={<IconCalendar size={16} />}
            value={custom}
            onChange={(value) =>
              setCustom([
                value[0] ? dayjs(value[0]).format('YYYY-MM-DD') : null,
                value[1] ? dayjs(value[1]).format('YYYY-MM-DD') : null,
              ])
            }
            maxDate={new Date()}
            w={250}
          />
        )}
        <SegmentedControl
          value={kind}
          onChange={(value) => setKind(value as Kind)}
          data={[
            { value: 'PRODUCTION', label: 'Продакшн' },
            { value: 'REWORK', label: 'Переробка' },
            { value: 'all', label: 'Усе' },
          ]}
        />
      </Group>

      {!range ? (
        <EmptyState icon={<IconCalendar size={32} stroke={1.4} />} text="Оберіть початок і кінець періоду" />
      ) : work.isLoading ? (
        <Skeleton height={300} radius="lg" />
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <StatCard
              label="Прошито плат"
              value={formatNumber(total)}
              hint={range[0] === range[1] ? formatDate(range[0]) : `${formatDate(range[0])} – ${formatDate(range[1])}`}
              icon={<IconCpu size={24} />}
              color="violet"
            />
            <StatCard
              label="Прошивальників"
              value={byWorker.length}
              hint={byWorker.length ? `у середньому ${formatNumber(total / byWorker.length)} плат` : undefined}
              icon={<IconUsersGroup size={24} />}
              color="teal"
            />
            <StatCard
              label="Робочих днів"
              value={days}
              hint={days ? `у середньому ${formatNumber(total / days)} плат за день` : undefined}
              icon={<IconCalendar size={24} />}
            />
          </SimpleGrid>

          {rows.length === 0 ? (
            <EmptyState icon={<IconCpu size={32} stroke={1.4} />} text="За цей період нічого не прошито" />
          ) : (
            <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
              <WorkerTable rows={rows} byWorker={byWorker} total={total} />
              <Stack gap="lg">
                <TotalsCard title="За днями" items={byDay.map(([day, n]) => [formatDate(day), n])} total={total} />
                <TotalsCard title="За прошивками" items={byFirmware} total={total} />
              </Stack>
            </SimpleGrid>
          )}
          {kind === 'all' && rows.length > 0 && (
            <Text size="xs" c="dimmed">
              Типи записів:{' '}
              {totals(rows, (row) => row.registrationType)
                .map(([type, n]) => `${KIND_LABELS[type] ?? type} ${formatNumber(n)}`)
                .join(' · ')}
            </Text>
          )}
        </>
      )}
    </Stack>
  );
}

/** Each worker's boards, with the firmware they flashed. */
function WorkerTable({
  rows,
  byWorker,
  total,
}: {
  rows: FlashingWork[];
  byWorker: [string, number][];
  total: number;
}) {
  return (
    <Card withBorder radius="lg" padding="md">
      <Title order={5} mb="sm">
        За працівниками
      </Title>
      <Table verticalSpacing={8}>
        <Table.Tbody>
          {byWorker.map(([name, boards]) => (
            <Table.Tr key={name}>
              <Table.Td>
                <Text size="sm" fw={600}>
                  {name}
                </Text>
                <Text size="xs" c="dimmed">
                  {totals(
                    rows.filter((row) => (row.userName || '—') === name),
                    (row) => row.firmwareName || '—',
                  )
                    .map(([fw, n]) => `${fw}: ${formatNumber(n)}`)
                    .join(' · ')}
                </Text>
                <Progress value={(boards / total) * 100} size="sm" mt={4} color="brand" />
              </Table.Td>
              <Table.Td ta="right" fw={700} w={1} style={{ whiteSpace: 'nowrap' }}>
                {formatNumber(boards)}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Card>
  );
}

function TotalsCard({ title, items, total }: { title: string; items: [string, number][]; total: number }) {
  const max = Math.max(...items.map(([, n]) => n), 1);
  return (
    <Card withBorder radius="lg" padding="md">
      <Group justify="space-between" mb="sm">
        <Title order={5}>{title}</Title>
        <Text size="sm" c="dimmed">
          разом {formatNumber(total)}
        </Text>
      </Group>
      <Stack gap={6}>
        {items.map(([label, n]) => (
          <Group key={label} gap="sm" wrap="nowrap">
            <Text size="sm" w={170} truncate style={{ flex: 'none' }}>
              {label}
            </Text>
            <Progress value={(n / max) * 100} size="lg" radius="sm" style={{ flex: 1 }} color="brand" />
            <Text size="sm" fw={700} w={60} ta="right" style={{ flex: 'none' }}>
              {formatNumber(n)}
            </Text>
          </Group>
        ))}
      </Stack>
    </Card>
  );
}
