import { useQuery } from '@tanstack/react-query';
import { Alert, Anchor, Group, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { keys, warehouseApi } from '../../api/endpoints';
import { formatQuantity, isLow } from '../../lib/warehouse';

/** Items below their minimum; nothing when all is fine. */
export function LowStock({ onOpenBalances }: { onOpenBalances: () => void }) {
  const balances = useQuery({ queryKey: keys.warehouse('balances', null), queryFn: () => warehouseApi.balances(null) });
  const low = (balances.data ?? []).filter((row) => !row.archived && isLow(row.quantity, row.minQuantity));
  if (low.length === 0) return null;
  return (
    <Alert color="orange" variant="light" icon={<IconAlertTriangle size={18} />} title={`Закінчується: ${low.length}`}>
      <Group gap="md" wrap="wrap">
        {low.slice(0, 8).map((row) => (
          <Text key={row.itemId} size="sm">
            {row.name}: <b>{formatQuantity(row.quantity, row.unit)}</b>
            <Text span c="dimmed" size="xs"> (мін. {formatQuantity(row.minQuantity)})</Text>
          </Text>
        ))}
        <Anchor size="sm" component="button" type="button" onClick={onOpenBalances}>
          Усі залишки
        </Anchor>
      </Group>
    </Alert>
  );
}
