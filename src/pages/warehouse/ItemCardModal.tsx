import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Group, Modal, Skeleton, Stack, Table, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import dayjs from 'dayjs';
import { keys, warehouseApi } from '../../api/endpoints';
import { formatDate, toIsoDate } from '../../lib/format';
import { DOCUMENT_TYPE_COLORS, DOCUMENT_TYPE_LABELS, formatQuantity } from '../../lib/warehouse';

/** Movements of one item over a period: opening balance, each document, closing balance. */
export function ItemCardModal({ itemId, title, onClose }: { itemId: number; title: string; onClose: () => void }) {
  const [range, setRange] = useState<[string | null, string | null]>([
    dayjs().startOf('month').format('YYYY-MM-DD'),
    dayjs().format('YYYY-MM-DD'),
  ]);
  const [from, to] = range;
  const ready = Boolean(from && to);
  const card = useQuery({
    queryKey: keys.warehouse('card', itemId, from, to),
    queryFn: () => warehouseApi.card(itemId, from, to),
    enabled: ready,
  });
  const unit = card.data?.item.unit;

  return (
    <Modal opened onClose={onClose} title={`Рух: ${title}`} size="xl">
      <Stack>
        <DatePickerInput
          type="range"
          label="Період"
          value={range}
          onChange={(value) => setRange([toIsoDate(value[0]), toIsoDate(value[1])])}
          valueFormat="DD.MM.YYYY"
          w={260}
        />
        {card.isLoading || !card.data ? (
          <Skeleton height={120} />
        ) : (
          <Table striped withTableBorder>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Дата</Table.Th>
                <Table.Th>Документ</Table.Th>
                <Table.Th>Контрагент</Table.Th>
                <Table.Th ta="right">Рух</Table.Th>
                <Table.Th ta="right">Залишок</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              <Table.Tr>
                <Table.Td colSpan={4}>
                  <Text size="sm" c="dimmed">
                    Залишок на початок {formatDate(card.data.from)}
                  </Text>
                </Table.Td>
                <Table.Td ta="right" fw={600}>
                  {formatQuantity(card.data.opening, unit)}
                </Table.Td>
              </Table.Tr>
              {card.data.rows.map((row, index) => (
                <Table.Tr key={`${row.documentId}-${index}`}>
                  <Table.Td>{formatDate(row.date)}</Table.Td>
                  <Table.Td>
                    <Group gap={6} wrap="nowrap">
                      <Badge size="sm" variant="light" color={DOCUMENT_TYPE_COLORS[row.type]}>
                        {DOCUMENT_TYPE_LABELS[row.type]}
                      </Badge>
                      <Text size="sm" ff="monospace">
                        {row.number}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>{row.counterparty || '—'}</Table.Td>
                  <Table.Td ta="right" c={row.quantity < 0 ? 'red' : 'teal'} fw={600}>
                    {row.quantity > 0 ? '+' : ''}
                    {formatQuantity(row.quantity)}
                  </Table.Td>
                  <Table.Td ta="right">{formatQuantity(row.balance, unit)}</Table.Td>
                </Table.Tr>
              ))}
              {card.data.rows.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Text size="sm" c="dimmed" ta="center">
                      За період руху не було
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
              <Table.Tr>
                <Table.Td colSpan={4}>
                  <Text size="sm" c="dimmed">
                    Залишок на кінець {formatDate(card.data.to)}
                  </Text>
                </Table.Td>
                <Table.Td ta="right" fw={700}>
                  {formatQuantity(card.data.closing, unit)}
                </Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Modal>
  );
}
