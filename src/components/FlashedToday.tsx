import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, Group, Modal, Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconBox, IconChevronRight } from '@tabler/icons-react';
import { Link } from 'react-router';
import { boardsApi, keys } from '../api/endpoints';
import type { FlashedSummary } from '../api/types';
import { formatNumber } from '../lib/format';

/** Boards flashed today, by firmware; a firmware opens the list of its boxes (links: a box opens its page). */
export function FlashedToday({ links = true }: { links?: boolean }) {
  const summary = useQuery({ queryKey: keys.boxes('today-summary'), queryFn: boardsApi.todaySummary });
  const [open, setOpen] = useState<FlashedSummary | null>(null);

  return (
    <Card withBorder padding="md">
      <Title order={5} mb="sm">
        Прошиті плати за сьогодні
      </Title>
      {summary.data?.length ? (
        <Stack gap={4}>
          {summary.data.map((row) => (
            <UnstyledButton key={`${row.name}-${row.firmware}`} onClick={() => setOpen(row)}>
              <Paper withBorder radius="md" px="sm" py={6} className="hoverable">
                <Group justify="space-between" wrap="nowrap" gap="xs">
                  <Stack gap={0} miw={0}>
                    <Text size="sm" truncate>
                      {row.firmware || 'Прошивка не вказана'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {row.boxes?.length ?? 0} кор.
                    </Text>
                  </Stack>
                  <Group gap={4} wrap="nowrap">
                    <Text fw={700}>{formatNumber(Number(row.quantity))}</Text>
                    <IconChevronRight size={14} color="var(--mantine-color-dimmed)" />
                  </Group>
                </Group>
              </Paper>
            </UnstyledButton>
          ))}
        </Stack>
      ) : (
        <Text c="dimmed" size="sm">
          {summary.isLoading ? 'Завантаження…' : 'Сьогодні ще нічого не прошито'}
        </Text>
      )}

      <Modal opened={Boolean(open)} onClose={() => setOpen(null)} title={open?.firmware || 'Коробки'} size="lg">
        <Stack gap="xs">
          {(open?.boxes ?? []).length === 0 && (
            <Text size="sm" c="dimmed">
              Коробки не знайдені
            </Text>
          )}
          {(open?.boxes ?? []).map((box) => (
            <UnstyledButton
              key={box.id}
              {...((links ? { component: Link, to: `/box/${box.id}` } : { style: { cursor: 'default' } }) as object)}
              onClick={() => setOpen(null)}
            >
              <Paper withBorder radius="md" p="sm" className="hoverable">
                <Group justify="space-between" wrap="nowrap" gap="sm">
                  <Group gap="sm" wrap="nowrap" miw={0}>
                    <Badge variant="light" color="gray" size="lg" tt="none" leftSection={<IconBox size={14} />}>
                      {box.id}
                    </Badge>
                    <Stack gap={0} miw={0}>
                      <Text size="sm" ff="monospace" truncate>
                        {box.serialNumbersText || '—'}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {box.worker || 'Не вказано'}
                      </Text>
                    </Stack>
                  </Group>
                  <Text fw={700} style={{ whiteSpace: 'nowrap' }}>
                    {box.quantity ?? 0} шт
                  </Text>
                </Group>
              </Paper>
            </UnstyledButton>
          ))}
        </Stack>
      </Modal>
    </Card>
  );
}
