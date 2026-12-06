import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, Group, SegmentedControl, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import dayjs from 'dayjs';
import { journalApi, keys, shiftsApi } from '../api/endpoints';
import type { WorkerCompletion } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { PageHeader } from '../components/common';
import { formatDuration, formatNumber, toIsoDate } from '../lib/format';
import { workLabel } from '../lib/labels';

type Range = [Date | null, Date | null];

const PRESETS: Record<string, () => Range> = {
  today: () => [dayjs().startOf('day').toDate(), dayjs().startOf('day').toDate()],
  week: () => [dayjs().subtract(6, 'day').toDate(), dayjs().toDate()],
  month: () => [dayjs().startOf('month').toDate(), dayjs().endOf('month').toDate()],
  prev: () => [
    dayjs().subtract(1, 'month').startOf('month').toDate(),
    dayjs().subtract(1, 'month').endOf('month').toDate(),
  ],
};

export default function WorkLogPage() {
  const [preset, setPreset] = useState('month');
  const [range, setRange] = useState<Range>(PRESETS.month());
  const from = toIsoDate(range[0]);
  const to = toIsoDate(range[1] ?? range[0]);

  const completion = useQuery({
    queryKey: keys.journal('all', from, to),
    queryFn: () => journalApi.completion(from!, to!),
    enabled: Boolean(from && to),
  });
  const shifts = useQuery({ queryKey: keys.shifts('all'), queryFn: shiftsApi.list });

  // Worked time per worker in the period, from the shifts.
  const workedByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const shift of shifts.data ?? []) {
      if (!from || !to || shift.workDate < from || shift.workDate > to) continue;
      const name = shift.userName ?? '';
      map.set(name, (map.get(name) ?? 0) + (shift.actualSeconds ?? 0));
    }
    return map;
  }, [shifts.data, from, to]);

  const workers = useMemo(() => {
    const map = new Map<string, { worker: string; normative: number; quantity: number }>();
    for (const row of completion.data ?? []) {
      const item = map.get(row.worker) ?? { worker: row.worker, normative: 0, quantity: 0 };
      item.normative += Number(row.normativeSeconds);
      item.quantity += Number(row.quantity);
      map.set(row.worker, item);
    }
    return [...map.values()].sort((a, b) => b.normative - a.normative);
  }, [completion.data]);

  const columns: Column<WorkerCompletion>[] = [
    { key: 'worker', label: 'Працівник' },
    {
      key: 'operationStatus',
      label: 'Робота',
      value: (row) => workLabel(row.operationStatus),
    },
    {
      key: 'quantity',
      label: 'Кількість',
      value: (row) => Number(row.quantity),
      render: (row) => formatNumber(Number(row.quantity), 1),
      align: 'right',
    },
    {
      key: 'normativeSeconds',
      label: 'Норматив',
      value: (row) => Number(row.normativeSeconds),
      render: (row) => formatDuration(row.normativeSeconds),
      align: 'right',
    },
  ];

  return (
    <Stack gap="lg">
      <PageHeader title="Журнал роботи" description="Виконана робота працівників за період" />

      <Group gap="sm" wrap="wrap">
        <SegmentedControl
          value={preset}
          onChange={(value) => {
            setPreset(value);
            if (PRESETS[value]) setRange(PRESETS[value]());
          }}
          data={[
            { value: 'today', label: 'Сьогодні' },
            { value: 'week', label: '7 днів' },
            { value: 'month', label: 'Цей місяць' },
            { value: 'prev', label: 'Минулий' },
          ]}
        />
        <DatePickerInput
          type="range"
          value={range}
          onChange={(value) => {
            setPreset('custom');
            setRange(value as Range);
          }}
          valueFormat="DD.MM.YYYY"
          w={240}
          allowSingleDateInRange
        />
      </Group>

      {workers.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
          {workers.map((worker) => {
            const worked = workedByUser.get(worker.worker) ?? 0;
            const percent = worked > 0 ? Math.round((worker.normative / worked) * 100) : null;
            return (
              <Card key={worker.worker} withBorder padding="md">
                <Group justify="space-between" wrap="nowrap" mb={4}>
                  <Text fw={600} lineClamp={1}>
                    {worker.worker}
                  </Text>
                  {percent !== null && (
                    <Badge color={percent >= 100 ? 'green' : 'orange'} variant="light">
                      {percent}%
                    </Badge>
                  )}
                </Group>
                <Text size="sm" c="dimmed">
                  Норматив: <b>{formatDuration(worker.normative)}</b>
                </Text>
                <Text size="sm" c="dimmed">
                  Відпрацьовано: <b>{worked ? formatDuration(worked) : '—'}</b>
                </Text>
              </Card>
            );
          })}
        </SimpleGrid>
      )}

      <Stack gap="xs">
        <Title order={4}>Деталі</Title>
        <DataTable
          rows={completion.data}
          loading={completion.isLoading}
          error={completion.error}
          columns={columns}
          rowKey={(row) => `${row.workerUsername}-${row.operationStatus}`}
          initialSort={{ key: 'worker', direction: 'asc' }}
          searchPlaceholder="Працівник або робота"
          emptyText="За цей період роботи не записано"
        />
      </Stack>
    </Stack>
  );
}
