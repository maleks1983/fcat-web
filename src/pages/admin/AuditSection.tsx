import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Group, Select, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { auditApi } from '../../api/endpoints';
import type { AuditEntry } from '../../api/types';
import { AuditFields } from '../../components/ChangeHistory';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { auditAction, auditEntity } from '../../lib/audit';
import { formatDateTime } from '../../lib/format';

const ACTION_COLORS: Record<string, string> = { create: 'green', update: 'blue', delete: 'red' };

/** «Журнал змін»: every change made in the app, who and when, with the data sent. */
export function AuditSection() {
  const [range, setRange] = useState<[string | null, string | null]>([
    dayjs().subtract(6, 'day').format('YYYY-MM-DD'),
    dayjs().format('YYYY-MM-DD'),
  ]);
  const [entity, setEntity] = useState<string | null>(null);
  const [from, to] = range;
  const entries = useQuery({
    queryKey: ['audit', 'list', from, to],
    queryFn: () => auditApi.list({ from: from!, to: to!, limit: 2000 }),
    enabled: Boolean(from && to),
  });
  const entities = [...new Set((entries.data ?? []).map((e) => e.entity))].sort();
  const rows = (entries.data ?? []).filter((e) => !entity || e.entity === entity);

  const columns: Column<AuditEntry>[] = [
    { key: 'at', label: 'Коли', searchable: false, render: (row) => formatDateTime(row.at) },
    { key: 'userName', label: 'Хто', value: (row) => `${row.userName ?? ''} ${row.username ?? ''}`, render: (row) => row.userName ?? row.username ?? '—' },
    {
      key: 'entity',
      label: 'Що',
      value: (row) => `${auditEntity(row.entity)} ${row.entityId ?? ''}`,
      render: (row) => (
        <Text size="sm">
          {auditEntity(row.entity)}
          {row.entityId != null && <Text span c="dimmed"> №{row.entityId}</Text>}
        </Text>
      ),
    },
    {
      key: 'action',
      label: 'Дія',
      value: (row) => auditAction(row.action),
      render: (row) => (
        <Badge variant="light" color={ACTION_COLORS[row.action] ?? 'slate'} tt="none">
          {auditAction(row.action)}
        </Badge>
      ),
    },
    { key: 'body', label: 'Дані', sortable: false, render: (row) => <AuditFields entry={row} max={8} /> },
    { key: 'path', label: 'Адреса', hidden: true, render: (row) => <Text size="xs" ff="monospace">{row.method} {row.path}</Text> },
  ];

  return (
    <DataTable
      rows={rows}
      loading={entries.isLoading}
      error={entries.error}
      columns={columns}
      rowKey={(row) => row.id}
      tableId="audit"
      emptyText="За цей період змін не записано"
      toolbar={
        <Group gap="xs">
          <DatePickerInput
            type="range"
            valueFormat="DD.MM.YYYY"
            leftSection={<IconCalendar size={16} />}
            value={range}
            onChange={(value) =>
              setRange([
                value[0] ? dayjs(value[0]).format('YYYY-MM-DD') : null,
                value[1] ? dayjs(value[1]).format('YYYY-MM-DD') : null,
              ])
            }
            maxDate={new Date()}
            w={240}
          />
          <Select
            placeholder="Усе"
            clearable
            data={entities.map((e) => ({ value: e, label: auditEntity(e) }))}
            value={entity}
            onChange={setEntity}
            w={220}
          />
        </Group>
      }
    />
  );
}
