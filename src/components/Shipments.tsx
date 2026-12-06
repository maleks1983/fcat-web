import { useQuery } from '@tanstack/react-query';
import { Badge, Group, Paper, Skeleton, Stack, Text } from '@mantine/core';
import { IconBox } from '@tabler/icons-react';
import { Link } from 'react-router';
import { keys, ordersApi } from '../api/endpoints';
import { OrderStatusBadge } from './common';

/** Customer parcels whose rework is done and that must be sent back, with their boxes. */
export function Shipments({ includeInProgress = false }: { includeInProgress?: boolean }) {
  const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });

  if (reworks.isLoading) return <Skeleton height={90} radius="lg" />;

  const list = (reworks.data ?? []).filter(
    (item) => includeInProgress || item.status === 'AWAITING_SHIPMENT',
  );

  if (list.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        Посилок, що чекають відправки, немає
      </Text>
    );
  }

  return (
    <Stack gap="xs">
      {list.map((item) => (
        <Paper key={item.id} withBorder radius="md" p="sm">
          <Group justify="space-between" wrap="nowrap" align="flex-start">
            <Stack gap={2} style={{ minWidth: 0 }}>
              <Text fw={700} ff="monospace" size="sm">
                №{item.trackingNumberIn}
              </Text>
              <Text size="xs" c="dimmed" lineClamp={1}>
                {item.productName} · {item.quantity} шт
              </Text>
              {item.boxIds && item.boxIds.length > 0 && (
                <Group gap={4} mt={4}>
                  {item.boxIds.map((boxId) => (
                    <Badge
                      key={boxId}
                      component={Link}
                      to={`/box/${boxId}`}
                      variant="outline"
                      color="gray"
                      tt="none"
                      leftSection={<IconBox size={11} />}
                      style={{ cursor: 'pointer' }}
                    >
                      {boxId}
                    </Badge>
                  ))}
                </Group>
              )}
            </Stack>
            <OrderStatusBadge status={item.status} active={item.activeOperationStatus} />
          </Group>
        </Paper>
      ))}
    </Stack>
  );
}
