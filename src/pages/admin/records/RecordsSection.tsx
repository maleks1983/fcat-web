import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Group, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconAlertTriangle, IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, keys } from '../../../api/endpoints';
import type { AdminRecordKind } from '../../../api/types';
import { DataTable } from '../../../components/DataTable';
import type { Column } from '../../../components/DataTable';
import type { Option } from '../../../components/EditableValue';
import { RowActions } from '../../../components/common';
import { useAction, useDelete } from '../../../lib/mutations';

const iso = (date: dayjs.Dayjs) => date.format('YYYY-MM-DD');

/**
 * A table of records written by the flashing stations, for one period (a week by default).
 * Every cell with an editor saves on its own; a row can be deleted.
 */
export function RecordsSection<T extends { id: number }>({
  kind,
  what,
  columns,
  label,
  searchPlaceholder,
  initialFrom,
  sortKey = 'createdAt',
  toolbarExtra,
  rowActions,
}: {
  kind: AdminRecordKind;
  /** "прошиту плату", "коробку": used in the delete question. */
  what: string;
  columns: Column<T>[];
  /** Name of a row in the delete question. */
  label: (row: T) => string;
  searchPlaceholder: string;
  /** First day shown at first; a week ago by default. */
  initialFrom?: string;
  /** Column sorted newest first. */
  sortKey?: string;
  toolbarExtra?: ReactNode;
  /** Replaces the delete button. */
  rowActions?: (row: T) => ReactNode;
}) {
  const [range, setRange] = useState<[string | null, string | null]>([
    initialFrom ?? iso(dayjs().subtract(6, 'day')),
    iso(dayjs()),
  ]);
  const [from, to] = range;
  const ready = Boolean(from && to);

  const records = useQuery({
    queryKey: keys.boxes('admin', kind, from, to),
    queryFn: () => adminApi.records<T>(kind, from!, to!),
    enabled: ready,
  });

  const save = useAction(
    ({ id, field, value }: { id: number; field: string; value: unknown }) => adminApi.patch(kind, id, field, value),
    { invalidate: [['boxes'], ['plans'], ['journal']], success: 'Збережено' },
  );
  const remove = useDelete((id: number) => adminApi.remove(kind, id), { invalidate: [['boxes']], what });

  return (
    <>
      {records.data?.truncated && (
        <Alert color="yellow" icon={<IconAlertTriangle size={18} />} mb="sm" radius="md">
          За цей період записів забагато, показано лише останні {records.data.rows.length}. Звузьте період.
        </Alert>
      )}
      <DataTable
        rows={records.data?.rows}
        loading={records.isLoading}
        error={records.error}
        columns={columns}
        rowKey={(row) => row.id}
        tableId={`admin-${kind}`}
        searchPlaceholder={searchPlaceholder}
        pageSize={50}
        initialSort={{ key: sortKey, direction: 'desc' }}
        onCellSave={(row, field, value) => save.run({ id: row.id, field, value }).then(() => undefined)}
        rowActions={rowActions ?? ((row) => <RowActions onDelete={() => remove(row.id, label(row))} />)}
        toolbar={
          <Group gap="xs" wrap="nowrap">
            <DatePickerInput
              type="range"
              allowSingleDateInRange
              value={range}
              onChange={setRange}
              valueFormat="DD.MM.YYYY"
              leftSection={<IconCalendar size={16} />}
              maxDate={new Date()}
              w={230}
              aria-label="Період"
            />
            {toolbarExtra}
            {records.data && (
              <Text size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                {records.data.rows.length} зап.
              </Text>
            )}
          </Group>
        }
      />
    </>
  );
}

/** People for a worker cell: those with a flasher number (the stations know workers by it). */
export function useFlasherOptions(): Option[] {
  const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
  return useMemo(
    () =>
      (people.data ?? [])
        .filter((person) => person.flasherId != null)
        .map((person) => ({
          value: String(person.flasherId),
          label: `${person.name} · №${person.flasherId}${person.active ? '' : ' (неактивний)'}`,
        })),
    [people.data],
  );
}
