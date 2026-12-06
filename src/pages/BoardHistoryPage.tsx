import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  Badge,
  Button,
  Card,
  Group,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Timeline,
  Title,
} from '@mantine/core';
import { IconCircleCheck, IconCircleDashed, IconCpu, IconSearch } from '@tabler/icons-react';
import { boardsApi } from '../api/endpoints';
import type { BoardHistory } from '../api/types';
import { OrderStatusBadge, PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { formatDate, formatDateTime } from '../lib/format';
import { workLabel } from '../lib/labels';

type Mode = 'serial' | 'tracking';

export default function BoardHistoryPage() {
  // ?ttn=… (from an order's window) opens the history of that order straight away.
  const [params] = useSearchParams();
  const ttn = params.get('ttn');
  const [mode, setMode] = useState<Mode>(ttn ? 'tracking' : 'serial');
  const [input, setInput] = useState(ttn ?? '');
  const [submitted, setSubmitted] = useState<{ mode: Mode; value: string } | null>(
    ttn ? { mode: 'tracking', value: ttn } : null,
  );

  const query = useQuery({
    queryKey: ['boxes', 'history', submitted],
    queryFn: () =>
      submitted!.mode === 'serial'
        ? boardsApi.history({ serialNumber: submitted!.value })
        : boardsApi.history({ trackingNumber: Number(submitted!.value) }),
    enabled: Boolean(submitted?.value),
  });

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (value) setSubmitted({ mode, value });
  };

  return (
    <Stack gap="lg">
      <PageHeader title="Історія плат" description="Усе, що відбувалося з платою: прошивка, завдання, замовлення" />

      <Card withBorder padding="md">
        <form onSubmit={search}>
          <Group gap="sm" wrap="wrap" align="flex-end">
            <SegmentedControl
              value={mode}
              onChange={(value) => setMode(value as Mode)}
              data={[
                { value: 'serial', label: 'Серійний номер' },
                { value: 'tracking', label: 'ТТН замовлення' },
              ]}
            />
            <TextInput
              placeholder={mode === 'serial' ? 'Відскануйте або введіть номер' : 'Номер ТТН'}
              leftSection={<IconSearch size={16} />}
              value={input}
              onChange={(event) => setInput(event.currentTarget.value)}
              inputMode={mode === 'tracking' ? 'numeric' : 'text'}
              autoFocus
              style={{ flex: 1, minWidth: 220 }}
              size="md"
            />
            <Button type="submit" size="md" loading={query.isFetching}>
              Знайти
            </Button>
          </Group>
        </form>
      </Card>

      {!submitted ? (
        <EmptyState
          icon={<IconCpu size={32} stroke={1.4} color="var(--mantine-color-dimmed)" />}
          text="Відскануйте серійний номер плати сканером або введіть його вручну"
        />
      ) : query.error ? (
        <Text c="red">{(query.error as Error).message}</Text>
      ) : query.data && query.data.length === 0 ? (
        <EmptyState icon={<IconSearch size={28} color="var(--mantine-color-dimmed)" />} text="Нічого не знайдено" />
      ) : (
        <SimpleGrid cols={{ base: 1, lg: 2 }}>
          {(query.data ?? []).map((board, index) => (
            <BoardCard key={`${board.serialNumber}-${index}`} board={board} />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function BoardCard({ board }: { board: BoardHistory }) {
  return (
    <Card withBorder padding="lg" radius="lg">
      <Group justify="space-between" mb="sm" wrap="nowrap">
        <Stack gap={0}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Серійний номер
          </Text>
          <Title order={3} ff="monospace">
            {board.serialNumber}
          </Title>
        </Stack>
        <Badge
          size="lg"
          color={board.flashResult?.toUpperCase().includes('OK') || board.flashResult === 'SUCCESS' ? 'green' : 'gray'}
          variant="light"
          tt="none"
        >
          {board.flashResult ?? board.registrationType ?? '—'}
        </Badge>
      </Group>

      <SimpleGrid cols={2} spacing="xs" mb="md">
        <Info label="Продукт" value={board.productName} />
        <Info label="Прошивка" value={board.firmwareName} />
        <Info label="Мікроконтролер" value={board.mcuName} />
        <Info label="Станція" value={board.stationName} />
        <Info label="Прошито" value={formatDateTime(board.flashedAt)} />
        <Info label="Коробка" value={board.boxId} />
      </SimpleGrid>

      {board.orderRequestId && (
        <Group gap="xs" mb="md">
          <Text size="sm">Замовлення №{board.trackingNumberIn ?? board.orderRequestId}</Text>
          {board.orderStatus && <OrderStatusBadge status={board.orderStatus} />}
          {board.trackingNumberOut && (
            <Text size="sm" c="dimmed">
              ТТН назад: {board.trackingNumberOut}
            </Text>
          )}
        </Group>
      )}

      {board.operations && board.operations.length > 0 && (
        <>
          <Text size="sm" fw={600} mb="xs">
            Операції
          </Text>
          <Timeline bulletSize={22} lineWidth={2} active={board.operations.filter((op) => op.completed).length - 1}>
            {board.operations.map((op, index) => (
              <Timeline.Item
                key={`${op.taskId}-${index}`}
                bullet={op.completed ? <IconCircleCheck size={14} /> : <IconCircleDashed size={14} />}
                title={workLabel(op.operationStatus)}
              >
                <Text size="xs" c="dimmed">
                  {op.performedBy ?? 'не призначено'} · {formatDate(op.planDate)}
                  {op.completedAt ? ` · завершено ${formatDateTime(op.completedAt)}` : ''}
                </Text>
              </Timeline.Item>
            ))}
          </Timeline>
        </>
      )}
    </Card>
  );
}

function Info({ label, value }: { label: string; value: unknown }) {
  return (
    <Stack gap={0}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500}>
        {value === null || value === undefined || value === '' ? '—' : String(value)}
      </Text>
    </Stack>
  );
}
