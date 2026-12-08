import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Group, Modal, NumberInput, Select, Stack, Text, TextInput, Tooltip } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconArrowBackUp, IconPlus, IconRefresh } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { adminApi, journalApi, operationsApi } from '../../api/endpoints';
import type { AdminJournalEntry } from '../../api/types';
import type { Column } from '../../components/DataTable';
import type { Option } from '../../components/EditableValue';
import { formatDate, formatNumber } from '../../lib/format';
import { useAction } from '../../lib/mutations';
import { confirmAction } from '../../lib/notify';
import { RecordsSection } from './records/RecordsSection';

const INVALIDATE = [['boxes'], ['journal'], ['plans']];

function usePeopleOptions(): Option[] {
  const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
  return useMemo(
    () =>
      (people.data ?? []).map((person) => ({
        value: person.id,
        label: person.active ? person.name : `${person.name} (неактивний)`,
      })),
    [people.data],
  );
}

function useOperationOptions(): Option[] {
  const operations = useQuery({ queryKey: ['operations', 'all'], queryFn: () => operationsApi.list(), staleTime: 60_000 });
  return useMemo(
    () => (operations.data ?? []).map((operation) => ({ value: String(operation.id), label: operation.name })),
    [operations.data],
  );
}

/**
 * The work journal: how much of each operation a worker did on a day. It is built from completed
 * tasks; a row corrected or added here is "вручну" and stays when the journal is rebuilt.
 * Returning a row to the tasks drops the correction.
 */
export function WorkJournalSection() {
  const people = usePeopleOptions();
  const operations = useOperationOptions();
  const [adding, setAdding] = useState(false);

  const sync = useAction(journalApi.sync, {
    invalidate: INVALIDATE,
    success: (result) => `Журнал перераховано, записів: ${result?.saved ?? 0}`,
  });

  const reset = useAction((id: number) => adminApi.remove('work-journal', id), {
    invalidate: INVALIDATE,
    success: 'Запис знову рахується із завдань',
  });

  const columns: Column<AdminJournalEntry>[] = [
    {
      key: 'date',
      label: 'День',
      render: (row) => formatDate(row.date),
      editor: { type: 'date' },
    },
    {
      key: 'userId',
      label: 'Працівник',
      value: (row) => row.worker,
      render: (row) => row.worker,
      editor: { type: 'select', options: people },
    },
    {
      key: 'operationId',
      label: 'Операція',
      value: (row) => row.operation,
      render: (row) => row.operation,
      editor: { type: 'select', options: operations },
    },
    {
      key: 'quantity',
      label: 'Кількість',
      align: 'right',
      render: (row) => <Text fw={600}>{formatNumber(row.quantity, 2)}</Text>,
      editor: { type: 'number', min: 0, step: 1, decimalScale: 2 },
    },
    {
      key: 'manual',
      label: 'Джерело',
      searchable: false,
      render: (row) =>
        row.manual ? (
          <Badge variant="light" color="orange" tt="none">
            вручну
          </Badge>
        ) : (
          <Badge variant="light" color="gray" tt="none">
            із завдань
          </Badge>
        ),
    },
    {
      key: 'note',
      label: 'Примітка',
      render: (row) =>
        row.note || (
          <Text span c="dimmed" size="sm">
            —
          </Text>
        ),
      editor: { type: 'text', placeholder: 'Чому виправлено' },
      hideOnMobile: true,
    },
  ];

  return (
    <>
      <RecordsSection<AdminJournalEntry>
        kind="work-journal"
        what="запис журналу"
        columns={columns}
        label={(row) => `${row.worker}, ${row.operation}`}
        searchPlaceholder="Працівник, операція, примітка"
        initialFrom={dayjs().startOf('month').format('YYYY-MM-DD')}
        sortKey="date"
        toolbarExtra={
          <>
            <Tooltip label="Перерахувати журнал із виконаних завдань, якщо в ньому чогось бракує. Записи «вручну» лишаються.">
              <Button
                size="sm"
                variant="light"
                leftSection={<IconRefresh size={16} />}
                loading={sync.pending}
                onClick={() => void sync.run(undefined).catch(() => undefined)}
              >
                Перерахувати
              </Button>
            </Tooltip>
            <Button size="sm" leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
              Додати
            </Button>
          </>
        }
        rowActions={(row) =>
          row.manual ? (
            <Tooltip label="Повернути до значення із завдань">
              <ActionIcon
                variant="subtle"
                aria-label="Повернути до значення із завдань"
                loading={reset.pending}
                onClick={async () => {
                  const confirmed = await confirmAction({
                    title: 'Повернути запис до завдань?',
                    message: `Ручне виправлення «${row.worker}, ${row.operation}» за ${formatDate(row.date)} буде скасовано: день перерахується із завершених завдань.`,
                    confirmLabel: 'Повернути',
                  });
                  if (confirmed) await reset.run(row.id).catch(() => undefined);
                }}
              >
                <IconArrowBackUp size={18} />
              </ActionIcon>
            </Tooltip>
          ) : null
        }
      />
      <AddEntry opened={adding} onClose={() => setAdding(false)} people={people} operations={operations} />
    </>
  );
}

function AddEntry({
  opened,
  onClose,
  people,
  operations,
}: {
  opened: boolean;
  onClose: () => void;
  people: Option[];
  operations: Option[];
}) {
  const [date, setDate] = useState<string | null>(dayjs().format('YYYY-MM-DD'));
  const [userId, setUserId] = useState<string | null>(null);
  const [operationId, setOperationId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | string>('');
  const [note, setNote] = useState('');
  const add = useAction(adminApi.addJournal, { invalidate: INVALIDATE, success: 'Запис додано' });
  const ready = Boolean(date && userId && operationId && quantity !== '' && Number(quantity) >= 0);

  const submit = async () => {
    if (!ready) return;
    try {
      await add.run({ date: date!, userId: userId!, operationId: Number(operationId), quantity: Number(quantity), note });
      setQuantity('');
      setNote('');
      onClose();
    } catch {
      /* already reported */
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Новий запис журналу" centered>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Запис буде позначено «вручну». Якщо за цей день у працівника вже є така операція із завдань, її замінить цей
          запис.
        </Text>
        <DateInput label="День" value={date} onChange={setDate} valueFormat="DD.MM.YYYY" maxDate={new Date()} required />
        <Select label="Працівник" data={people} value={userId} onChange={setUserId} searchable required />
        <Select label="Операція" data={operations} value={operationId} onChange={setOperationId} searchable required />
        <NumberInput label="Кількість" value={quantity} onChange={setQuantity} min={0} decimalScale={2} required />
        <TextInput label="Примітка" placeholder="Чому додано" value={note} onChange={(event) => setNote(event.currentTarget.value)} />
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button onClick={() => void submit()} disabled={!ready} loading={add.pending}>
            Додати
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
