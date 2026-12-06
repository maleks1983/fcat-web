import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { DateInput, DateTimePicker } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { keys, operationsApi, shiftsApi, usersApi } from '../../api/endpoints';
import type { WorkShift, WorkShiftSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import {
  formatDate,
  formatDuration,
  formatTime,
  personName,
  toIsoDate,
  toIsoDateTime,
} from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';

function toSave(shift: WorkShift): WorkShiftSave {
  return {
    userId: shift.userId,
    workDate: shift.workDate,
    startedAt: shift.startedAt,
    finishedAt: shift.finishedAt,
    operations: (shift.operations ?? [])
      .filter((op) => op.operationId !== null)
      .map((op) => ({ operationId: op.operationId!, quantity: op.quantity ?? 0 })),
  };
}

export function ShiftsSection() {
  const shifts = useQuery({ queryKey: keys.shifts('all'), queryFn: shiftsApi.list });
  const [editing, setEditing] = useState<WorkShift | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: number; dto: WorkShiftSave }) => shiftsApi.update(id, dto),
    { invalidate: [['shifts']], success: 'Збережено' },
  );
  const remove = useDelete(shiftsApi.remove, { invalidate: [['shifts']], what: 'робочу зміну' });

  const columns: Column<WorkShift>[] = [
    { key: 'userName', label: 'Працівник' },
    {
      key: 'workDate',
      label: 'Дата',
      editor: { type: 'date' },
      render: (s) => formatDate(s.workDate),
    },
    {
      key: 'time',
      label: 'Час',
      value: (s) => s.startedAt,
      render: (s) => `${formatTime(s.startedAt)} – ${s.finishedAt ? formatTime(s.finishedAt) : '…'}`,
      searchable: false,
    },
    {
      key: 'actualSeconds',
      label: 'Фактично',
      render: (s) => (s.actualSeconds ? formatDuration(s.actualSeconds) : '—'),
      align: 'right',
    },
    {
      key: 'standardSeconds',
      label: 'Норматив',
      render: (s) => (s.standardSeconds ? formatDuration(s.standardSeconds) : '—'),
      align: 'right',
      hideOnMobile: true,
    },
    {
      key: 'status',
      label: 'Стан',
      render: (s) =>
        s.status === 'IN_PROGRESS' ? (
          <Badge color="blue" tt="none">Триває</Badge>
        ) : (
          <Badge color="green" variant="light" tt="none">Завершено</Badge>
        ),
    },
    {
      key: 'operations',
      wrap: true,
      label: 'Операції',
      sortable: false,
      value: (s) => (s.operations ?? []).map((op) => op.operationName).join(', '),
      render: (s) =>
        s.operations?.length ? (
          <Text size="sm" lineClamp={2} maw={280}>
            {s.operations.map((op) => `${op.operationName} × ${op.quantity}`).join(', ')}
          </Text>
        ) : (
          <Text c="dimmed" span>—</Text>
        ),
      hideOnMobile: true,
    },
  ];

  return (
    <>
      <DataTable
        rows={shifts.data}
        loading={shifts.isLoading}
        error={shifts.error}
        columns={columns}
        rowKey={(s) => s.id}
        initialSort={{ key: 'workDate', direction: 'desc' }}
        searchPlaceholder="Пошук за працівником"
        onCellSave={(s, key, value) =>
          update.run({ id: s.id, dto: { ...toSave(s), [key]: value } }).then(() => undefined)
        }
        rowActions={(s) => (
          <RowActions onEdit={() => setEditing(s)} onDelete={() => remove(s.id, s.userName ?? undefined)} />
        )}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Додати зміну вручну
          </Button>
        }
      />
      {editing && (
        <ShiftForm shift={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

/**
 * Create or edit a work shift. For a new shift, preset can fill in the worker and the day
 * (the shift then runs 08:00–17:00 by default).
 */
export function ShiftForm({
  shift,
  preset,
  onClose,
}: {
  shift: WorkShift | null;
  preset?: { userId: string; workDate: string };
  onClose: () => void;
}) {
  const usersQuery = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
  const operationsQuery = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
  const users = useMemo(
    () =>
      (usersQuery.data ?? [])
        // Deactivated people are not offered, unless the shift being edited is theirs.
        .filter((u) => u.active !== false || u.id === shift?.userId)
        .map((u) => ({
        value: u.id,
        label: personName(u.lastName, u.firstName) || u.phone,
      })),
    [usersQuery.data, shift?.userId],
  );
  const operations = useMemo(
    () => (operationsQuery.data ?? []).map((op) => ({ value: String(op.id), label: op.name })),
    [operationsQuery.data],
  );
  const presetDay = preset ? dayjs(preset.workDate) : null;
  const save = useAction(
    (dto: WorkShiftSave) => (shift ? shiftsApi.update(shift.id, dto) : shiftsApi.createManual(dto)),
    { invalidate: [['shifts']], success: 'Зміну збережено' },
  );

  const form = useForm({
    initialValues: {
      userId: shift?.userId ?? preset?.userId ?? (null as string | null),
      workDate: dayjs(shift?.workDate ?? preset?.workDate ?? undefined).toDate() as Date | null,
      startedAt: shift?.startedAt
        ? dayjs(shift.startedAt).toDate()
        : ((presetDay ?? dayjs()).hour(8).minute(0).second(0).toDate() as Date | null),
      finishedAt: shift?.finishedAt
        ? dayjs(shift.finishedAt).toDate()
        : ((presetDay ? presetDay.hour(17).minute(0).second(0).toDate() : null) as Date | null),
      operations: (shift?.operations ?? [])
        .filter((op) => op.operationId !== null)
        .map((op) => ({ operationId: String(op.operationId), quantity: op.quantity ?? 0 })),
    },
    validate: {
      userId: (value) => (value ? null : 'Оберіть працівника'),
      workDate: (value) => (value ? null : 'Вкажіть дату'),
      finishedAt: (value, values) =>
        value && values.startedAt && dayjs(value).isBefore(values.startedAt) ? 'Кінець раніше за початок' : null,
    },
  });

  return (
    <Modal opened onClose={onClose} title={shift ? 'Редагування зміни' : preset ? 'Додати час роботи' : 'Нова зміна'} size="lg">
      <form
        onSubmit={form.onSubmit(async (v) => {
          try {
            await save.run({
              userId: v.userId!,
              workDate: toIsoDate(v.workDate)!,
              startedAt: toIsoDateTime(v.startedAt),
              finishedAt: toIsoDateTime(v.finishedAt),
              operations: v.operations
                .filter((op) => op.operationId)
                .map((op) => ({ operationId: Number(op.operationId), quantity: Number(op.quantity) || 0 })),
            });
            onClose();
          } catch {
            /* shown */
          }
        })}
      >
        <Stack>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select label="Працівник" withAsterisk data={users} searchable {...form.getInputProps('userId')} />
            <DateInput label="Дата" withAsterisk valueFormat="DD.MM.YYYY" {...form.getInputProps('workDate')} />
            <DateTimePicker label="Початок" valueFormat="DD.MM.YYYY HH:mm" {...form.getInputProps('startedAt')} />
            <DateTimePicker
              label="Кінець"
              valueFormat="DD.MM.YYYY HH:mm"
              clearable
              {...form.getInputProps('finishedAt')}
            />
          </SimpleGrid>

          <Divider label="Виконані операції" labelPosition="left" />
          {form.values.operations.length === 0 && (
            <Text size="sm" c="dimmed">
              Операцій немає
            </Text>
          )}
          {form.values.operations.map((_, index) => (
            <Group key={index} gap="xs" wrap="nowrap" align="flex-end">
              <Select
                label={index === 0 ? 'Операція' : undefined}
                data={operations}
                searchable
                style={{ flex: 1 }}
                {...form.getInputProps(`operations.${index}.operationId`)}
              />
              <NumberInput
                label={index === 0 ? 'Кількість' : undefined}
                min={0}
                w={110}
                {...form.getInputProps(`operations.${index}.quantity`)}
              />
              <ActionIcon
                variant="subtle"
                color="red"
                size="lg"
                onClick={() => form.removeListItem('operations', index)}
                aria-label="Прибрати операцію"
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
          ))}
          <Button
            variant="light"
            leftSection={<IconPlus size={16} />}
            onClick={() => form.insertListItem('operations', { operationId: '', quantity: 1 })}
            w="fit-content"
          >
            Додати операцію
          </Button>

          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
