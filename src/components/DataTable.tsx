import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ActionIcon,
  Alert,
  Box,
  Card,
  Center,
  Checkbox,
  Menu,
  Tooltip,
  Group,
  Pagination,
  ScrollArea,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { useDebouncedValue, useLocalStorage, useMediaQuery } from '@mantine/hooks';
import {
  IconAlertTriangle,
  IconChevronDown,
  IconChevronUp,
  IconColumns3,
  IconDatabaseOff,
  IconSearch,
  IconSelector,
} from '@tabler/icons-react';
import { EditableValue } from './EditableValue';
import type { EditorSpec } from './EditableValue';
import { matchesSearch } from '../lib/format';
import classes from './DataTable.module.css';

export interface Column<T> {
  key: string;
  label: string;
  /** Raw value: used for sorting, searching and as the editor's starting value. */
  value?: (row: T) => unknown;
  /** How the value is shown. Default: the raw value as text. */
  render?: (row: T) => ReactNode;
  /** Makes the cell editable in place; onCellSave of the table receives the new value. */
  editor?: EditorSpec | ((row: T) => EditorSpec | null);
  sortable?: boolean;
  searchable?: boolean;
  align?: 'left' | 'right' | 'center';
  /** Not shown in the phone (card) layout. */
  hideOnMobile?: boolean;
  /** Not shown in the desktop table (card layout only). */
  hideOnDesktop?: boolean;
  /** Hidden in the desktop table until switched on in the "Колонки" menu (needs tableId). */
  hidden?: boolean;
}

interface Props<T> {
  rows: T[] | undefined;
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: unknown;
  /** Saves one changed cell. Present → cells with an editor become editable. */
  onCellSave?: (row: T, key: string, value: unknown) => Promise<void>;
  /** Buttons at the end of each row (or at the bottom of each card). */
  rowActions?: (row: T) => ReactNode;
  /** Title of a card on phones. Default: the first column. */
  cardTitle?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  /** Extra filters or buttons next to the search field. */
  toolbar?: ReactNode;
  searchPlaceholder?: string;
  emptyText?: string;
  pageSize?: number;
  initialSort?: { key: string; direction: 'asc' | 'desc' };
  rowStyle?: (row: T) => React.CSSProperties | undefined;
  /** Names the table so the columns chosen in the "Колонки" menu are kept between visits. */
  tableId?: string;
}

const PAGE_SIZES = ['10', '25', '50', '100'];

/** A column's value in a row: its own getter, else the row field of the same name. */
function valueOf<T>(column: Column<T>, row: T): unknown {
  return column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
}

export function DataTable<T>({
  rows,
  columns: givenColumns,
  rowKey,
  loading,
  error,
  onCellSave,
  rowActions,
  cardTitle,
  onRowClick,
  toolbar,
  searchPlaceholder = 'Пошук…',
  emptyText = 'Записів немає',
  pageSize: initialPageSize = 25,
  initialSort,
  rowStyle,
  tableId,
}: Props<T>) {
  // Which optional columns are on: kept per table in the browser.
  const [shown, setShown] = useLocalStorage<Record<string, boolean>>({
    key: `fcat-columns:${tableId ?? 'none'}`,
    defaultValue: {},
  });
  const isShown = (column: Column<T>) => shown[column.key] ?? !column.hidden;
  // The order of the columns, dragged by their headers: kept per table in the browser too.
  const [columnOrder, setColumnOrder] = useLocalStorage<string[]>({
    key: `fcat-column-order:${tableId ?? 'none'}`,
    defaultValue: [],
  });
  const columns = useMemo(
    () => (tableId ? orderColumns(givenColumns, columnOrder) : givenColumns),
    [givenColumns, columnOrder, tableId],
  );
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const moveColumn = (from: string, to: string) => {
    if (from === to) return;
    const keys = columns.map((column) => column.key).filter((key) => key !== from);
    keys.splice(keys.indexOf(to) + (columns.findIndex((c) => c.key === from) < columns.findIndex((c) => c.key === to) ? 1 : 0), 0, from);
    setColumnOrder(keys);
  };
  const isMobile = useMediaQuery('(max-width: 48em)');
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filtered = useMemo(() => {
    const list = rows ?? [];
    const searchable = columns.filter((column) => column.searchable !== false);
    const found = debouncedSearch
      ? list.filter((row) =>
          matchesSearch(debouncedSearch, ...searchable.map((column) => valueOf(column, row))),
        )
      : list;
    if (!sort) return found;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return found;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...found].sort((a, b) => factor * compare(valueOf(column, a), valueOf(column, b)));
  }, [rows, columns, debouncedSearch, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: string) => {
    setPage(1);
    setSort((current) =>
      current?.key !== key
        ? { key, direction: 'asc' }
        : current.direction === 'asc'
          ? { key, direction: 'desc' }
          : null,
    );
  };

  const cell = (column: Column<T>, row: T): ReactNode => {
    const raw = valueOf(column, row);
    const display = column.render ? column.render(row) : formatRaw(raw);
    const editor = typeof column.editor === 'function' ? column.editor(row) : column.editor;
    if (!editor || !onCellSave) return display;
    return (
      <EditableValue
        value={raw}
        display={display}
        editor={editor}
        onSave={(value) => onCellSave(row, column.key, value)}
      />
    );
  };

  const header = (
    <Group justify="space-between" gap="sm" mb="sm" wrap="wrap">
      <TextInput
        leftSection={<IconSearch size={16} />}
        placeholder={searchPlaceholder}
        value={search}
        onChange={(event) => {
          setSearch(event.currentTarget.value);
          setPage(1);
        }}
        className={classes.search}
      />
      {(toolbar || (tableId && !isMobile)) && (
        <Group gap="sm" wrap="wrap">
          {toolbar}
          {tableId && !isMobile && (
            <Menu closeOnItemClick={false} position="bottom-end" shadow="md">
              <Menu.Target>
                <Tooltip label="Колонки">
                  <ActionIcon variant="default" size="lg" aria-label="Колонки">
                    <IconColumns3 size={18} />
                  </ActionIcon>
                </Tooltip>
              </Menu.Target>
              <Menu.Dropdown mah="70vh" style={{ overflowY: 'auto' }}>
                <Menu.Label>Показувати колонки (порядок — перетягуванням заголовків)</Menu.Label>
                {columns
                  .filter((column) => !column.hideOnDesktop)
                  .map((column) => (
                    <Menu.Item
                      key={column.key}
                      leftSection={<Checkbox size="xs" readOnly checked={isShown(column)} tabIndex={-1} />}
                      onClick={() => setShown((current) => ({ ...current, [column.key]: !isShown(column) }))}
                    >
                      {column.label}
                    </Menu.Item>
                  ))}
                <Menu.Divider />
                <Menu.Item
                  onClick={() =>
                    setShown(
                      Object.fromEntries(
                        columns.filter((column) => !column.hideOnDesktop).map((column) => [column.key, true]),
                      ),
                    )
                  }
                >
                  Показати всі
                </Menu.Item>
                <Menu.Item
                  onClick={() => {
                    setShown({});
                    setColumnOrder([]);
                  }}
                >
                  Як було спочатку
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </Group>
      )}
    </Group>
  );

  if (error) {
    return (
      <Box>
        {header}
        <Alert color="red" icon={<IconAlertTriangle />} title="Не вдалося завантажити дані">
          {error instanceof Error ? error.message : String(error)}
        </Alert>
      </Box>
    );
  }

  const footer = filtered.length > 0 && (
    <Group justify="space-between" mt="md" gap="sm">
      <Group gap="xs">
        <Text size="sm" c="dimmed">
          {filtered.length === (rows?.length ?? 0)
            ? `Усього: ${filtered.length}`
            : `Знайдено: ${filtered.length} з ${rows?.length ?? 0}`}
        </Text>
        {!isMobile && (
          <Select
            size="xs"
            w={80}
            data={PAGE_SIZES}
            value={String(pageSize)}
            allowDeselect={false}
            onChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
            }}
            aria-label="Рядків на сторінці"
          />
        )}
      </Group>
      {pages > 1 && (
        <Pagination
          size={isMobile ? 'sm' : 'md'}
          value={currentPage}
          onChange={setPage}
          total={pages}
          siblings={isMobile ? 0 : 1}
        />
      )}
    </Group>
  );

  const empty = (
    <Center py="xl">
      <Stack align="center" gap={6}>
        <IconDatabaseOff size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />
        <Text c="dimmed" size="sm">
          {debouncedSearch ? 'Нічого не знайдено' : emptyText}
        </Text>
      </Stack>
    </Center>
  );

  if (isMobile) {
    const cardColumns = columns.filter((column) => !column.hideOnMobile);
    // With a custom title every column goes into the card body; otherwise the first is the title.
    const [titleColumn, ...rest] = cardColumns;
    const detailColumns = cardTitle ? cardColumns : rest;
    return (
      <Box>
        {header}
        {loading && !rows ? (
          <Stack gap="sm">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} height={110} radius="md" />
            ))}
          </Stack>
        ) : visible.length === 0 ? (
          empty
        ) : (
          <Stack gap="sm">
            {visible.map((row) => (
              <Card
                key={rowKey(row)}
                withBorder
                radius="md"
                padding="sm"
                className={onRowClick ? classes.clickable : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                style={rowStyle?.(row)}
              >
                <Text fw={600} mb={6} component="div">
                  {cardTitle ? cardTitle(row) : titleColumn && cell(titleColumn, row)}
                </Text>
                <Stack gap={4}>
                  {detailColumns.map((column) => (
                    <Group key={column.key} gap="xs" wrap="nowrap" align="flex-start">
                      <Text size="xs" c="dimmed" w={110} style={{ flex: 'none' }} pt={3}>
                        {column.label}
                      </Text>
                      <Box size="sm" style={{ flex: 1, minWidth: 0 }} component="div" fz="sm">
                        {cell(column, row)}
                      </Box>
                    </Group>
                  ))}
                </Stack>
                {rowActions && (
                  <Group
                    justify="flex-end"
                    gap="xs"
                    mt="sm"
                    pt="xs"
                    className={classes.cardActions}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {rowActions(row)}
                  </Group>
                )}
              </Card>
            ))}
          </Stack>
        )}
        {footer}
      </Box>
    );
  }

  const tableColumns = columns.filter((column) => !column.hideOnDesktop && (!tableId || isShown(column)));

  return (
    <Box>
      {header}
      <ScrollArea type="auto" scrollbars="x" offsetScrollbars="x" className={classes.scroll}>
        <Table
          highlightOnHover
          verticalSpacing="xs"
          className={classes.table}
        >
          <Table.Thead>
            <Table.Tr>
              {tableColumns.map((column) => {
                const sortable = column.sortable !== false;
                const active = sort?.key === column.key;
                return (
                  <Table.Th
                    key={column.key}
                    ta={column.align}
                    draggable={Boolean(tableId)}
                    className={tableId ? classes.draggable : undefined}
                    data-dragging={dragKey === column.key || undefined}
                    data-drop={
                      dragKey && dropKey === column.key && dragKey !== column.key
                        ? columns.findIndex((c) => c.key === dragKey) < columns.findIndex((c) => c.key === column.key)
                          ? 'after'
                          : 'before'
                        : undefined
                    }
                    title={tableId ? 'Перетягніть, щоб змінити порядок колонок' : undefined}
                    onDragStart={(event) => {
                      setDragKey(column.key);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', column.key);
                    }}
                    onDragOver={(event) => {
                      if (!dragKey) return;
                      event.preventDefault();
                      setDropKey(column.key);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (dragKey) moveColumn(dragKey, column.key);
                      setDragKey(null);
                      setDropKey(null);
                    }}
                    onDragEnd={() => {
                      setDragKey(null);
                      setDropKey(null);
                    }}
                  >
                    {sortable ? (
                      <UnstyledButton
                        onClick={() => toggleSort(column.key)}
                        className={classes.sortButton}
                      >
                        <span>{column.label}</span>
                        {active ? (
                          sort?.direction === 'asc' ? (
                            <IconChevronUp size={14} />
                          ) : (
                            <IconChevronDown size={14} />
                          )
                        ) : (
                          <IconSelector size={14} className={classes.sortIdle} />
                        )}
                      </UnstyledButton>
                    ) : (
                      column.label
                    )}
                  </Table.Th>
                );
              })}
              <Table.Th className={classes.filler} aria-hidden />
              {rowActions && <Table.Th className={classes.actions} />}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {loading && !rows
              ? Array.from({ length: 6 }, (_, index) => (
                  <Table.Tr key={index}>
                    {tableColumns.map((column) => (
                      <Table.Td key={column.key}>
                        <Skeleton height={14} width={90} radius="sm" />
                      </Table.Td>
                    ))}
                    <Table.Td className={classes.filler} aria-hidden />
                    {rowActions && <Table.Td />}
                  </Table.Tr>
                ))
              : visible.map((row) => (
                  <Table.Tr
                    key={rowKey(row)}
                    className={onRowClick ? classes.clickable : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    style={rowStyle?.(row)}
                  >
                    {tableColumns.map((column) => (
                      <Table.Td key={column.key} ta={column.align}>
                        <div className={classes.content} data-align={column.align}>
                          {cell(column, row)}
                        </div>
                      </Table.Td>
                    ))}
                    <Table.Td className={classes.filler} aria-hidden />
                    {rowActions && (
                      <Table.Td className={classes.actions} onClick={(event) => event.stopPropagation()}>
                        <Group gap={4} wrap="nowrap" justify="flex-end">
                          {rowActions(row)}
                        </Group>
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
          </Table.Tbody>
        </Table>
        {!loading && visible.length === 0 && empty}
      </ScrollArea>
      {footer}
    </Box>
  );
}

/**
 * The columns in the saved order. A column the saved order does not know (added later)
 * goes right after the column it follows in the page's own list.
 */
function orderColumns<T>(columns: Column<T>[], saved: string[]): Column<T>[] {
  if (!saved.length) return columns;
  const byKey = new Map(columns.map((column) => [column.key, column]));
  const result = saved.filter((key) => byKey.has(key)).map((key) => byKey.get(key)!);
  columns.forEach((column, index) => {
    if (result.includes(column)) return;
    const after = index > 0 ? result.indexOf(columns[index - 1]) : -1;
    result.splice(after + 1, 0, column);
  });
  return result;
}

function compare(a: unknown, b: unknown): number {
  const empty = (value: unknown) => value === null || value === undefined || value === '';
  if (empty(a) && empty(b)) return 0;
  if (empty(a)) return 1;
  if (empty(b)) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), 'uk', { numeric: true, sensitivity: 'base' });
}

function formatRaw(value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') return <Text c="dimmed" span>—</Text>;
  if (typeof value === 'boolean') return value ? 'Так' : 'Ні';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}
