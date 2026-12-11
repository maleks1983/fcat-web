import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Checkbox, Group, SegmentedControl, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { keys, warehouseApi } from '../../api/endpoints';
import type { StockBalance, StockItemKind } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { today, toIsoDate } from '../../lib/format';
import { formatQuantity, isLow, ITEM_KIND_LABELS } from '../../lib/warehouse';
import { ItemCardModal } from './ItemCardModal';

type KindFilter = 'ALL' | StockItemKind;

/** Balance of every item at the end of the chosen day. A row opens the item's movements. */
export function BalancesTab() {
  const [date, setDate] = useState<string>(today());
  const [kind, setKind] = useState<KindFilter>('ALL');
  const [archived, setArchived] = useState(false);
  const [nonZero, setNonZero] = useState(false);
  const [opened, setOpened] = useState<StockBalance | null>(null);
  const isToday = date === today();
  const balances = useQuery({
    queryKey: keys.warehouse('balances', isToday ? null : date),
    queryFn: () => warehouseApi.balances(isToday ? null : date),
  });

  const rows = useMemo(
    () =>
      (balances.data ?? []).filter(
        (row) =>
          (kind === 'ALL' || row.kind === kind) &&
          (archived || !row.archived) &&
          (!nonZero || row.quantity !== 0),
      ),
    [balances.data, kind, archived, nonZero],
  );

  const columns: Column<StockBalance>[] = [
    {
      key: 'name',
      label: 'Позиція',
      sortable: true,
      render: (row) => (
        <Group gap={6} wrap="nowrap">
          <Text size="sm" fw={500}>
            {row.name}
          </Text>
          {row.archived && (
            <Badge size="xs" color="gray" variant="light">
              архів
            </Badge>
          )}
        </Group>
      ),
    },
    { key: 'kind', label: 'Вид', value: (row) => ITEM_KIND_LABELS[row.kind], sortable: true, hideOnMobile: true },
    { key: 'article', label: 'Артикул', render: (row) => row.article || '—', hideOnMobile: true },
    {
      key: 'quantity',
      label: 'Залишок',
      align: 'right',
      sortable: true,
      render: (row) => (
        <Text size="sm" fw={700} c={row.quantity < 0 ? 'red' : isLow(row.quantity, row.minQuantity) ? 'orange' : undefined}>
          {formatQuantity(row.quantity, row.unit)}
        </Text>
      ),
    },
    {
      key: 'minQuantity',
      label: 'Мінімум',
      align: 'right',
      render: (row) =>
        row.minQuantity ? (
          <Group gap={6} justify="flex-end" wrap="nowrap">
            {isLow(row.quantity, row.minQuantity) && (
              <Badge size="xs" color="orange" variant="light">
                мало
              </Badge>
            )}
            <Text size="sm" c="dimmed">
              {formatQuantity(row.minQuantity, row.unit)}
            </Text>
          </Group>
        ) : (
          '—'
        ),
      hideOnMobile: true,
    },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        loading={balances.isLoading}
        error={balances.error}
        columns={columns}
        rowKey={(row) => row.itemId}
        onRowClick={setOpened}
        initialSort={{ key: 'name', direction: 'asc' }}
        pageSize={50}
        tableId="warehouse-balances"
        emptyText="Позицій немає"
        toolbar={
          <Group gap="sm" wrap="wrap">
            <DateInput
              aria-label="Залишок на дату"
              value={date}
              onChange={(value) => setDate(toIsoDate(value) ?? today())}
              valueFormat="DD.MM.YYYY"
              maxDate={new Date()}
              w={130}
            />
            <SegmentedControl
              value={kind}
              onChange={(value) => setKind(value as KindFilter)}
              data={[
                { value: 'ALL', label: 'Усі' },
                { value: 'PRODUCT', label: 'Вироби' },
                { value: 'COMPONENT', label: 'Комплектуючі' },
              ]}
            />
            <Checkbox label="Лише наявні" checked={nonZero} onChange={(event) => setNonZero(event.currentTarget.checked)} />
            <Checkbox label="Архівні" checked={archived} onChange={(event) => setArchived(event.currentTarget.checked)} />
          </Group>
        }
      />
      {opened && <ItemCardModal itemId={opened.itemId} title={opened.name} onClose={() => setOpened(null)} />}
    </>
  );
}
