import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Loader,
  Modal,
  Pagination,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconArrowRight, IconKey, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { tablesApi } from '../../api/endpoints';
import type { DbColumn, DbRows } from '../../api/types';
import { EditableValue } from '../../components/EditableValue';
import { useAction } from '../../lib/mutations';
import { confirmAction } from '../../lib/notify';

const PAGE_SIZE = 50;
const INVALIDATE = [['admin', 'tables']];

/**
 * Any table of the database, as it is: every column, every row. Cells change one at a time; the
 * database checks the value (type, links, uniqueness) and refuses what does not fit.
 */
export function TablesSection() {
  const [params, setParams] = useSearchParams();
  const table = params.get('t');
  const q = params.get('q') ?? '';
  const page = Number(params.get('p') ?? '1') || 1;
  const [adding, setAdding] = useState(false);

  const open = (next: { t?: string | null; q?: string; p?: number }) => {
    const value = new URLSearchParams();
    const t = next.t === undefined ? table : next.t;
    if (t) value.set('t', t);
    if (next.q) value.set('q', next.q);
    if (next.p && next.p > 1) value.set('p', String(next.p));
    setParams(value);
  };

  const tables = useQuery({ queryKey: ['admin', 'tables'], queryFn: tablesApi.list });
  const rows = useQuery({
    queryKey: ['admin', 'tables', table, q, page],
    queryFn: () => tablesApi.rows(table!, q, page - 1, PAGE_SIZE),
    enabled: Boolean(table),
    placeholderData: keepPreviousData,
  });

  const data = rows.data?.table === table ? rows.data : undefined;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <Stack gap="md">
      <Group gap="sm" align="flex-end" wrap="wrap">
        <Select
          label="Таблиця"
          placeholder="Оберіть таблицю"
          searchable
          data={(tables.data ?? []).map((item) => ({ value: item.name, label: `${item.name} (${item.rows})` }))}
          value={table}
          onChange={(value) => open({ t: value, q: '', p: 1 })}
          w={320}
          nothingFoundMessage="Немає такої таблиці"
          rightSection={tables.isLoading ? <Loader size={14} /> : undefined}
        />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = new FormData(event.currentTarget).get('q');
            open({ q: String(value ?? '').trim(), p: 1 });
          }}
          style={{ flex: 1, minWidth: 220 }}
        >
          <TextInput
            label="Пошук у будь-якому стовпці"
            placeholder="Текст, номер, id…"
            leftSection={<IconSearch size={16} />}
            key={`${table}|${q}`}
            name="q"
            defaultValue={q}
            disabled={!table}
          />
        </form>
        {data && data.primaryKey.length > 0 && (
          <Button leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
            Додати рядок
          </Button>
        )}
      </Group>

      {!table ? (
        <Text c="dimmed" size="sm">
          Оберіть таблицю бази даних. Тут видно й можна змінити все як є, без перевірок, які роблять робочі
          розділи: база сама відмовить, якщо значення не підходить за типом, зв'язком чи унікальністю.
        </Text>
      ) : rows.error ? (
        <Text c="red">{(rows.error as Error).message}</Text>
      ) : !data ? (
        <Group justify="center" py="lg">
          <Loader />
        </Group>
      ) : (
        <>
          <Group justify="space-between" gap="xs">
            <Text size="sm" c="dimmed">
              Рядків: {data.total}
              {data.primaryKey.length === 0 && ' · у таблиці немає ключа, тому вона лише для перегляду'}
            </Text>
            {rows.isFetching && <Loader size="xs" />}
          </Group>
          <RowsTable data={data} onOpen={(t, value) => open({ t, q: value, p: 1 })} />
          {pages > 1 && <Pagination value={page} onChange={(p) => open({ q, p })} total={pages} size="sm" />}
          {adding && <AddRow data={data} onClose={() => setAdding(false)} />}
        </>
      )}
    </Stack>
  );
}

function RowsTable({ data, onOpen }: { data: DbRows; onOpen: (table: string, value: string) => void }) {
  const keyed = data.primaryKey.length > 0;
  const keyOf = (row: Record<string, string | null>) =>
    Object.fromEntries(data.primaryKey.map((name) => [name, row[name] ?? '']));

  const save = useAction(
    ({ row, column, value }: { row: Record<string, string | null>; column: DbColumn; value: string | null }) =>
      tablesApi.update(data.table, keyOf(row), column.name, value),
    { invalidate: INVALIDATE, success: 'Збережено' },
  );
  const remove = useAction((row: Record<string, string | null>) => tablesApi.remove(data.table, keyOf(row)), {
    invalidate: INVALIDATE,
    success: 'Рядок видалено',
  });

  if (data.rows.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        Рядків немає
      </Text>
    );
  }

  return (
    <Table.ScrollContainer minWidth={0}>
      <Table striped highlightOnHover withTableBorder verticalSpacing={4} fz="xs">
        <Table.Thead>
          <Table.Tr>
            {data.columns.map((column) => (
              <Table.Th key={column.name} style={{ whiteSpace: 'nowrap' }}>
                <Group gap={4} wrap="nowrap">
                  {column.primaryKey && <IconKey size={12} />}
                  <Text size="xs" fw={700} ff="monospace">
                    {column.name}
                  </Text>
                  <Tooltip
                    label={
                      column.references
                        ? `Посилання на ${column.references}`
                        : column.nullable
                          ? 'Може бути порожнім'
                          : 'Обов’язкове'
                    }
                  >
                    <Badge size="xs" variant="light" color={column.references ? "brand" : "gray"} tt="none" styles={{ label: { overflow: "visible" } }}>
                      {column.type}
                      {column.references ? ` → ${column.references}` : ''}
                    </Badge>
                  </Tooltip>
                </Group>
              </Table.Th>
            ))}
            {keyed && <Table.Th />}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {data.rows.map((row) => (
            <Table.Tr key={data.primaryKey.map((name) => row[name]).join('\u0000') || JSON.stringify(row)}>
              {data.columns.map((column) => (
                <Table.Td key={column.name} style={{ maxWidth: 280 }}>
                  <Cell
                    column={column}
                    value={row[column.name]}
                    editable={keyed && column.editable}
                    onSave={(value) => save.run({ row, column, value })}
                    onOpen={column.references ? (value) => onOpen(column.references!, value) : undefined}
                  />
                </Table.Td>
              ))}
              {keyed && (
                <Table.Td w={40}>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label="Видалити рядок"
                    onClick={async () => {
                      const confirmed = await confirmAction({
                        title: 'Видалити рядок?',
                        message: `Рядок ${data.primaryKey.map((name) => `${name} = ${row[name]}`).join(', ')} таблиці ${data.table} буде видалено без можливості відновлення.`,
                        confirmLabel: 'Видалити',
                        danger: true,
                      });
                      if (confirmed) await remove.run(row).catch(() => undefined);
                    }}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function Cell({
  column,
  value,
  editable,
  onSave,
  onOpen,
}: {
  column: DbColumn;
  value: string | null;
  editable: boolean;
  onSave: (value: string | null) => Promise<unknown>;
  onOpen?: (value: string) => void;
}) {
  const display =
    value === null ? (
      <Text span size="xs" c="dimmed" fs="italic">
        NULL
      </Text>
    ) : (
      <Text span size="xs" ff="monospace" lineClamp={2} style={{ wordBreak: 'break-all' }}>
        {value}
      </Text>
    );
  const link =
    onOpen && value !== null ? (
      <Tooltip label={`Відкрити в ${column.references}`}>
        <ActionIcon size="xs" variant="subtle" onClick={() => onOpen(value)} aria-label="Відкрити пов'язаний рядок">
          <IconArrowRight size={12} />
        </ActionIcon>
      </Tooltip>
    ) : null;

  if (!editable) {
    return (
      <Group gap={4} wrap="nowrap">
        {display}
        {link}
      </Group>
    );
  }
  if (column.type === 'bool') {
    return (
      <EditableValue
        value={value === 'true'}
        display={display}
        editor={{ type: 'boolean' }}
        onSave={async (next) => {
          await onSave(next ? 'true' : 'false');
        }}
      />
    );
  }
  const long = ['text', 'json', 'jsonb'].includes(column.type);
  return (
    <Group gap={4} wrap="nowrap">
      <EditableValue
        value={value ?? ''}
        display={display}
        editor={long ? { type: 'textarea' } : { type: 'text', placeholder: column.nullable ? 'порожньо = NULL' : undefined }}
        onSave={async (next) => {
          await onSave(String(next ?? ''));
        }}
      />
      {link}
    </Group>
  );
}

/** A new row: only the filled cells are sent, the database fills the rest with its defaults. */
function AddRow({ data, onClose }: { data: DbRows; onClose: () => void }) {
  const columns = useMemo(() => data.columns.filter((column) => column.editable || column.primaryKey), [data]);
  const [values, setValues] = useState<Record<string, string>>({});
  const add = useAction(() => tablesApi.insert(data.table, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''))), {
    invalidate: INVALIDATE,
    success: 'Рядок додано',
  });

  return (
    <Modal opened onClose={onClose} title={`Новий рядок: ${data.table}`} size="lg">
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          Порожні поля база заповнить сама (id, дати створення тощо), якщо для них є значення за замовчуванням.
        </Text>
        {columns.map((column) => (
          <TextInput
            key={column.name}
            label={
              <Text span size="sm" ff="monospace">
                {column.name}
              </Text>
            }
            description={`${column.type}${column.references ? ` → ${column.references}` : ''}${column.nullable ? '' : ', обов’язкове'}`}
            value={values[column.name] ?? ''}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setValues((current) => ({ ...current, [column.name]: value }));
            }}
          />
        ))}
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            loading={add.pending}
            onClick={async () => {
              try {
                await add.run(undefined);
                onClose();
              } catch {
                /* already reported */
              }
            }}
          >
            Додати
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
