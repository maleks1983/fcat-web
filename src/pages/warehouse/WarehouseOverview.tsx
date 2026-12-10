import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Grid, Group, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconBox, IconCpu, IconSearch } from '@tabler/icons-react';
import { keys, ordersApi } from '../../api/endpoints';
import { OrderStatusBadge } from '../../components/common';
import { Shipments } from '../../components/Shipments';
import { LowStock } from './LowStock';

/** Boxes, board history, parcels to send back and reworks in progress. */
export function WarehouseOverview({ onOpenBalances }: { onOpenBalances: () => void }) {
  const navigate = useNavigate();
  const [box, setBox] = useState('');
  const [serial, setSerial] = useState('');
  const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });
  const inWork = (reworks.data ?? []).filter((item) => item.status !== 'AWAITING_SHIPMENT');

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Card withBorder padding="md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (box.trim()) navigate(`/box/${encodeURIComponent(box.trim())}`);
            }}
          >
            <Group gap="sm" align="flex-end" wrap="wrap">
              <TextInput
                label="Відкрити коробку"
                placeholder="Номер коробки"
                leftSection={<IconBox size={16} />}
                inputMode="numeric"
                value={box}
                onChange={(event) => setBox(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 200 }}
                size="md"
              />
              <Button type="submit" size="md" leftSection={<IconSearch size={16} />}>
                Показати плати
              </Button>
            </Group>
          </form>
        </Card>

        <Card withBorder padding="md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const value = serial.trim();
              navigate(value ? `/board-history?serial=${encodeURIComponent(value)}` : '/board-history');
            }}
          >
            <Group gap="sm" align="flex-end" wrap="wrap">
              <TextInput
                label="Історія плати"
                placeholder="Серійний номер"
                leftSection={<IconCpu size={16} />}
                value={serial}
                onChange={(event) => setSerial(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 200 }}
                size="md"
              />
              <Button type="submit" size="md" leftSection={<IconSearch size={16} />}>
                Знайти
              </Button>
            </Group>
          </form>
        </Card>
      </SimpleGrid>

      <LowStock onOpenBalances={onOpenBalances} />

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Stack gap="sm">
            <Title order={4}>До відправки клієнтам</Title>
            <Shipments />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Stack gap="sm">
            <Title order={4}>Переробки в роботі</Title>
            {inWork.length === 0 ? (
              <Text c="dimmed" size="sm">
                {reworks.isLoading ? 'Завантаження…' : 'Немає посилок у роботі'}
              </Text>
            ) : (
              inWork.map((item) => (
                <Card key={item.id} withBorder padding="sm" radius="md">
                  <Group justify="space-between" wrap="nowrap">
                    <Stack gap={0} style={{ minWidth: 0 }}>
                      <Text fw={700} ff="monospace" size="sm">
                        №{item.trackingNumberIn}
                      </Text>
                      <Text size="xs" c="dimmed" lineClamp={1}>
                        {item.productName} · {item.quantity} шт
                      </Text>
                    </Stack>
                    <OrderStatusBadge status={item.status} active={item.activeOperationStatus} />
                  </Group>
                </Card>
              ))
            )}
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
