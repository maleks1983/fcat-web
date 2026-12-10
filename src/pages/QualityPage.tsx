import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Group, Progress, SegmentedControl, SimpleGrid, Skeleton, Stack, Table, Tabs, Text, Title } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconAlertTriangle, IconCalendar, IconReplace, IconTag } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { Link } from 'react-router';
import { keys, qualityApi } from '../api/endpoints';
import type { DefectRecord, QualityCountRow, QualityReplacement } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { PageHeader, RowActions, StatCard } from '../components/common';
import { EmptyState } from '../components/Section';
import { formatDate, formatDateTime, formatNumber, today } from '../lib/format';
import { workLabel } from '../lib/labels';
import { useAction, useDelete } from '../lib/mutations';

type Period = 'week' | 'month' | 'quarter' | 'custom';

function periodRange(period: Period, custom: [string | null, string | null]): [string, string] | null {
  const day = today();
  if (period === 'week') return [dayjs(day).subtract(6, 'day').format('YYYY-MM-DD'), day];
  if (period === 'month') return [dayjs(day).startOf('month').format('YYYY-MM-DD'), day];
  if (period === 'quarter') return [dayjs(day).subtract(89, 'day').format('YYYY-MM-DD'), day];
  return custom[0] && custom[1] ? [custom[0], custom[1]] : null;
}

/**
 * «Якість»: defects workers marked on their tasks and boards replaced at the stations, by reason,
 * product and operation. Replacements get their reason here.
 */
export default function QualityPage() {
  const [period, setPeriod] = useState<Period>('month');
  const [custom, setCustom] = useState<[string | null, string | null]>([null, null]);
  const range = periodRange(period, custom);
  const [from, to] = range ?? ['', ''];
  const summary = useQuery({
    queryKey: keys.quality('summary', from, to),
    queryFn: () => qualityApi.summary(from, to),
    enabled: Boolean(range),
  });
  const s = summary.data;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Якість"
        description="Брак, який позначили працівники, і заміни плат на станціях: що ламається, на чому і на якій операції"
      />
      <Group gap="sm" wrap="wrap">
        <SegmentedControl
          value={period}
          onChange={(value) => setPeriod(value as Period)}
          data={[
            { value: 'week', label: '7 днів' },
            { value: 'month', label: 'Цей місяць' },
            { value: 'quarter', label: '90 днів' },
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
      </Group>

      {!range ? (
        <EmptyState icon={<IconCalendar size={32} stroke={1.4} />} text="Оберіть початок і кінець періоду" />
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <StatCard
              label="Брак"
              value={s ? formatNumber(s.defects) : '…'}
              hint={`плат за ${formatDate(from)} – ${formatDate(to)}`}
              icon={<IconAlertTriangle size={24} />}
              color="red"
            />
            <StatCard
              label="Заміни плат"
              value={s ? formatNumber(s.replacements) : '…'}
              hint="на станціях за період"
              icon={<IconReplace size={24} />}
              color="orange"
            />
            <StatCard
              label="Заміни без причини"
              value={s ? formatNumber(s.replacementsWithoutReason) : '…'}
              hint="вкажіть причину у вкладці «Заміни плат»"
              icon={<IconTag size={24} />}
              color={s?.replacementsWithoutReason ? 'yellow' : 'gray'}
            />
          </SimpleGrid>

          <Tabs defaultValue="summary" keepMounted={false}>
            <Tabs.List mb="md">
              <Tabs.Tab value="summary">Підсумки</Tabs.Tab>
              <Tabs.Tab value="defects">Брак</Tabs.Tab>
              <Tabs.Tab value="replacements">Заміни плат</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="summary">
              {summary.isLoading || !s ? (
                <Skeleton height={240} radius="lg" />
              ) : s.defects + s.replacements === 0 ? (
                <EmptyState icon={<IconAlertTriangle size={32} stroke={1.4} />} text="За цей період браку й замін немає" />
              ) : (
                <SimpleGrid cols={{ base: 1, lg: 3 }}>
                  <CountCard title="За причиною" rows={s.byReason} />
                  <CountCard title="За продуктом" rows={s.byProduct} />
                  <CountCard title="За операцією" rows={s.byOperation} />
                </SimpleGrid>
              )}
            </Tabs.Panel>
            <Tabs.Panel value="defects">
              <DefectsTable from={from} to={to} />
            </Tabs.Panel>
            <Tabs.Panel value="replacements">
              <ReplacementsTable from={from} to={to} />
            </Tabs.Panel>
          </Tabs>
        </>
      )}
    </Stack>
  );
}

/** One breakdown: name, defects and replacements, with a bar of its share. */
function CountCard({ title, rows }: { title: string; rows: QualityCountRow[] }) {
  const max = Math.max(1, ...rows.map((row) => row.defects + row.replacements));
  return (
    <Card withBorder radius="lg" padding="md">
      <Title order={5} mb="sm">
        {title}
      </Title>
      <Table verticalSpacing={6}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th />
            <Table.Th ta="right">Брак</Table.Th>
            <Table.Th ta="right">Заміни</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => (
            <Table.Tr key={row.name}>
              <Table.Td>
                <Text size="sm">{row.name}</Text>
                <Progress.Root size={4} radius="xl" mt={4}>
                  <Progress.Section value={(row.defects / max) * 100} color="red" />
                  <Progress.Section value={(row.replacements / max) * 100} color="orange" />
                </Progress.Root>
              </Table.Td>
              <Table.Td ta="right" fw={600}>
                {row.defects || '—'}
              </Table.Td>
              <Table.Td ta="right" fw={600}>
                {row.replacements || '—'}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Card>
  );
}

function DefectsTable({ from, to }: { from: string; to: string }) {
  const defects = useQuery({ queryKey: keys.quality('defects', from, to), queryFn: () => qualityApi.defects(from, to) });
  const remove = useDelete(qualityApi.removeDefect, { invalidate: [keys.qualityAll], what: 'запис браку' });
  const columns: Column<DefectRecord>[] = [
    { key: 'createdAt', label: 'Коли', searchable: false, render: (row) => formatDateTime(row.createdAt) },
    { key: 'reasonName', label: 'Причина', render: (row) => <Text size="sm" fw={600}>{row.reasonName}</Text> },
    { key: 'quantity', label: 'К-сть', align: 'right', render: (row) => <Text size="sm" fw={700}>{row.quantity} шт</Text> },
    { key: 'productName', label: 'Продукт', render: (row) => row.productName ?? '—' },
    {
      key: 'operationName',
      label: 'Операція',
      value: (row) => row.operationName ?? (row.stage ? workLabel(row.stage) : null),
      render: (row) => row.operationName ?? (row.stage ? workLabel(row.stage) : '—'),
    },
    {
      key: 'task',
      label: 'Завдання',
      value: (row) => row.productionTaskId ?? row.orderRequestId,
      render: (row) =>
        row.boxId ? (
          <Text component={Link} to={`/box/${row.boxId}`} size="sm" c="brand">
            {row.productionTaskId ? `№${row.productionTaskId} · коробка ${row.boxId}` : `коробка ${row.boxId}`}
          </Text>
        ) : (
          '—'
        ),
    },
    { key: 'userName', label: 'Хто', render: (row) => row.userName ?? '—' },
    { key: 'note', label: 'Примітка', render: (row) => row.note ?? '—' },
  ];
  return (
    <DataTable
      rows={defects.data}
      loading={defects.isLoading}
      error={defects.error}
      columns={columns}
      rowKey={(row) => row.id}
      emptyText="За цей період браку не позначали"
      rowActions={(row) => <RowActions onDelete={() => remove(row.id, `${row.reasonName}, ${row.quantity} шт`)} />}
    />
  );
}

function ReplacementsTable({ from, to }: { from: string; to: string }) {
  const replacements = useQuery({
    queryKey: keys.quality('replacements', from, to),
    queryFn: () => qualityApi.replacements(from, to),
  });
  const reasons = useQuery({ queryKey: keys.quality('reasons'), queryFn: qualityApi.reasons, staleTime: 60_000 });
  const options = (reasons.data ?? [])
    .filter((reason) => reason.active)
    .map((reason) => ({ value: String(reason.id), label: reason.name }));
  const save = useAction(
    ({ row, reasonId, note }: { row: QualityReplacement; reasonId: number | null; note: string | null }) =>
      qualityApi.setReplacementReason(row.id, reasonId, note),
    { invalidate: [keys.qualityAll], success: 'Причину збережено' },
  );
  const columns: Column<QualityReplacement>[] = [
    { key: 'createdAt', label: 'Коли', searchable: false, render: (row) => formatDateTime(row.createdAt) },
    {
      key: 'oldSerial',
      label: 'Плата',
      value: (row) => `${row.oldSerial} ${row.newSerial}`,
      render: (row) => (
        <Text size="sm" ff="monospace">
          <Text component={Link} to={`/board-history?serial=${encodeURIComponent(row.oldSerial)}`} span c="brand">
            {row.oldSerial}
          </Text>
          {row.newSerial && row.newSerial !== row.oldSerial ? ` → ${row.newSerial}` : ' (новий МК)'}
        </Text>
      ),
    },
    {
      key: 'reasonId',
      label: 'Причина',
      editor: { type: 'select', options, clearable: true },
      value: (row) => (row.reasonId != null ? String(row.reasonId) : null),
      render: (row) =>
        row.reasonName ? (
          <Text size="sm" fw={600}>
            {row.reasonName}
          </Text>
        ) : (
          <Text size="sm" c="yellow.8">
            вказати причину
          </Text>
        ),
    },
    { key: 'note', label: 'Примітка', editor: { type: 'textarea' }, render: (row) => row.note ?? '—' },
    { key: 'productName', label: 'Продукт', render: (row) => row.productName ?? '—' },
    { key: 'boxNumber', label: 'Коробка', align: 'right', render: (row) => row.boxNumber ?? '—' },
    { key: 'userName', label: 'Хто', render: (row) => row.userName ?? '—' },
    { key: 'stationName', label: 'Станція', hidden: true, render: (row) => row.stationName || '—' },
  ];
  return (
    <DataTable
      rows={replacements.data}
      loading={replacements.isLoading}
      error={replacements.error}
      columns={columns}
      rowKey={(row) => row.id}
      tableId="quality-replacements"
      emptyText="За цей період плат не замінювали"
      onCellSave={(row, key, value) =>
        save
          .run({
            row,
            reasonId: key === 'reasonId' ? (value ? Number(value) : null) : row.reasonId,
            note: key === 'note' ? ((value as string | null) ?? null) : row.note,
          })
          .then(() => undefined)
      }
    />
  );
}
