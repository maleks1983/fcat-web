import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Card, Grid, Group, Paper, ScrollArea, Skeleton, Stack, Text, Title, Tooltip } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { keys, plansApi } from '../../api/endpoints';
import type { DatePlan } from '../../api/types';
import { WorkBadge } from '../../components/common';
import { toIsoDate, today } from '../../lib/format';

const amount = (plan: DatePlan) => plan.actualQuantity ?? plan.quantity ?? 0;

/**
 * What was finished on a day, whatever day it was planned for: how much was assembled for
 * each parcel and how much each worker did, by operation.
 */
export function DaySummary() {
  const [date, setDate] = useState(today());
  const plans = useQuery({
    queryKey: keys.plans('completed', date),
    queryFn: () => plansApi.list({ completedOn: date }),
  });

  const { parcels, workers, assembled } = useMemo(() => {
    const byParcel = new Map<string, { quantity: number; product: string | null }>();
    const byWorker = new Map<string, { total: number; work: Map<string, number> }>();
    for (const plan of plans.data ?? []) {
      if (plan.status === 'AWAITING_ASSEMBLY' && plan.trackingNumberIn) {
        const key = String(plan.trackingNumberIn);
        const parcel = byParcel.get(key) ?? { quantity: 0, product: plan.productName };
        parcel.quantity += amount(plan);
        byParcel.set(key, parcel);
      }
      const name = plan.startedBy || 'Не вказано';
      const worker = byWorker.get(name) ?? { total: 0, work: new Map() };
      worker.total += amount(plan);
      worker.work.set(plan.status ?? '', (worker.work.get(plan.status ?? '') ?? 0) + amount(plan));
      byWorker.set(name, worker);
    }
    return {
      parcels: [...byParcel.entries()].sort((a, b) => b[1].quantity - a[1].quantity),
      workers: [...byWorker.entries()].sort((a, b) => a[0].localeCompare(b[0], 'uk')),
      assembled: [...byParcel.values()].reduce((sum, parcel) => sum + parcel.quantity, 0),
    };
  }, [plans.data]);

  const shift = (days: number) => setDate(dayjs(date).add(days, 'day').format('YYYY-MM-DD'));
  const count = plans.data?.length ?? 0;

  return (
    <Card withBorder radius="lg" padding="lg" mb="lg">
      <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
        <Stack gap={0}>
          <Title order={4}>Підсумок дня</Title>
          <Text size="sm" c="dimmed">
            Завершені за день завдання, незалежно від дати плану
          </Text>
        </Stack>
        <Group gap={4} wrap="nowrap">
          <Tooltip label="Попередній день">
            <ActionIcon variant="default" size="lg" onClick={() => shift(-1)} aria-label="Попередній день">
              <IconChevronLeft size={16} />
            </ActionIcon>
          </Tooltip>
          <DateInput
            value={dayjs(date).toDate()}
            onChange={(value) => value && setDate(toIsoDate(value)!)}
            valueFormat="DD.MM.YYYY"
            w={130}
          />
          <Tooltip label="Наступний день">
            <ActionIcon
              variant="default"
              size="lg"
              onClick={() => shift(1)}
              disabled={date >= today()}
              aria-label="Наступний день"
            >
              <IconChevronRight size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {plans.isLoading ? (
        <Skeleton height={120} radius="md" />
      ) : count === 0 ? (
        <Text size="sm" c="dimmed">
          За цей день завершених завдань немає
        </Text>
      ) : (
        <Stack gap="md">
          <Group gap="xl">
            <Figure label="Завершено завдань" value={count} />
            <Figure label="Зібрано плат" value={assembled} />
            <Figure label="Посилок зібрано" value={parcels.length} />
            <Figure label="Працювало" value={workers.length} />
          </Group>

          <Grid gutter="md">
            <Grid.Col span={{ base: 12, md: 5 }}>
              <Text size="sm" fw={600} mb={6}>
                Зібрано за посилками
              </Text>
              {parcels.length === 0 ? (
                <Text size="sm" c="dimmed">
                  Складання за цей день не завершувалось
                </Text>
              ) : (
                <ScrollArea.Autosize mah={260} type="auto">
                  <Stack gap={4}>
                    {parcels.map(([ttn, parcel]) => (
                      <Paper key={ttn} withBorder radius="md" px="sm" py={6}>
                        <Group justify="space-between" wrap="nowrap">
                          <Stack gap={0} miw={0}>
                            <Text size="sm" fw={600} ff="monospace">
                              №{ttn}
                            </Text>
                            <Text size="xs" c="dimmed" truncate>
                              {parcel.product ?? 'Продукт не вказано'}
                            </Text>
                          </Stack>
                          <Text fw={700}>{parcel.quantity} шт</Text>
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                </ScrollArea.Autosize>
              )}
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 7 }}>
              <Text size="sm" fw={600} mb={6}>
                Працівники
              </Text>
              <ScrollArea.Autosize mah={260} type="auto">
                <Stack gap={4}>
                  {workers.map(([name, worker]) => (
                    <Paper key={name} withBorder radius="md" px="sm" py={6}>
                      <Group justify="space-between" wrap="nowrap" gap="sm">
                        <Stack gap={4} miw={0}>
                          <Text size="sm" fw={600} truncate>
                            {name}
                          </Text>
                          <Group gap={4}>
                            {[...worker.work.entries()].map(([status, quantity]) => (
                              <Group key={status} gap={4} wrap="nowrap">
                                <WorkBadge status={status} />
                                <Text size="xs" c="dimmed">
                                  {quantity}
                                </Text>
                              </Group>
                            ))}
                          </Group>
                        </Stack>
                        <Text fw={700} style={{ whiteSpace: 'nowrap' }}>
                          {worker.total} шт
                        </Text>
                      </Group>
                    </Paper>
                  ))}
                </Stack>
              </ScrollArea.Autosize>
            </Grid.Col>
          </Grid>
        </Stack>
      )}
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <Stack gap={0}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="xl" fw={700}>
        {value}
      </Text>
    </Stack>
  );
}
