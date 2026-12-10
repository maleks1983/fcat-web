import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, Paper, Skeleton, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconBox } from '@tabler/icons-react';
import { Link } from 'react-router';
import { keys, ordersApi } from '../api/endpoints';
import { OrderStatusBadge } from './common';

/** Customer parcels whose rework is done and that must be sent back, with their boxes (links: open them). */
export function Shipments({ includeInProgress = false, links = true }: { includeInProgress?: boolean; links?: boolean }) {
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
                      {...((links ? { component: Link, to: `/box/${boxId}` } : {}) as object)}
                      variant="outline"
                      color="gray"
                      tt="none"
                      leftSection={<IconBox size={11} />}
                      style={{ cursor: links ? 'pointer' : undefined }}
                    >
                      {boxId}
                    </Badge>
                  ))}
                </Group>
              )}
            </Stack>
            <Stack gap={6} align="flex-end">
              <OrderStatusBadge status={item.status} active={item.activeOperationStatus} />
              {links && (
                <Button
                  component={Link}
                  to={`/orders?open=${item.id}`}
                  size="compact-xs"
                  variant="light"
                  rightSection={<IconArrowRight size={12} />}
                >
                  Відкрити
                </Button>
              )}
            </Stack>
          </Group>
        </Paper>
      ))}
    </Stack>
  );
}
