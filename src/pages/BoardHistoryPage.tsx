import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  Anchor,
  Badge,
  Button,
  Card,
  Grid,
  Group,
  ScrollArea,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Timeline,
  Title,
} from '@mantine/core';
import {
  IconArrowRight,
  IconBox,
  IconCircleCheck,
  IconCircleDashed,
  IconCpu,
  IconReplace,
  IconSearch,
} from '@tabler/icons-react';
import { boardsApi } from '../api/endpoints';
import type { BoardHistory, BoardReplacement, BoxReport } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { OrderStatusBadge, PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { formatDate, formatDateTime } from '../lib/format';
import { mcuType, workLabel } from '../lib/labels';

type Mode = 'serial' | 'tracking';
type Search = { mode: Mode; value: string };

const same = (a: string | null | undefined, b: string | null | undefined) =>
  String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

export default function BoardHistoryPage() {
  // ?ttn=… (from an order's window) opens the history of that order straight away.
  const [params] = useSearchParams();
  const ttn = params.get('ttn');
  const [mode, setMode] = useState<Mode>(ttn ? 'tracking' : 'serial');
  const [input, setInput] = useState(ttn ?? '');
  const [submitted, setSubmitted] = useState<Search | null>(ttn ? { mode: 'tracking', value: ttn } : null);

  const bySerial = submitted?.mode === 'serial' ? submitted.value : null;

  const history = useQuery({
    queryKey: ['boxes', 'history', submitted],
    queryFn: () =>
      submitted!.mode === 'serial'
        ? boardsApi.history({ serialNumber: submitted!.value })
        : boardsApi.history({ trackingNumber: Number(submitted!.value) }),
    enabled: Boolean(submitted?.value),
  });
  // After a replacement the old serial has no registration of its own: the swap still tells where it went.
  const replacements = useQuery({
    queryKey: ['boxes', 'replacements', bySerial],
    queryFn: () => boardsApi.replacements(bySerial!),
    enabled: Boolean(bySerial),
  });

  const items = history.data ?? [];
  const selected = bySerial ? (items.find((item) => same(item.serialNumber, bySerial)) ?? items[0]) : undefined;
  const others = useMemo(
    () => (selected ? items.filter((item) => !same(item.serialNumber, selected.serialNumber)) : items),
    [items, selected],
  );

  const open = (next: Search) => {
    setMode(next.mode);
    setInput(next.value);
    setSubmitted(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (value) setSubmitted({ mode, value });
  };

  const loading = history.isLoading || replacements.isLoading;
  const nothing = !loading && items.length === 0 && (replacements.data ?? []).length === 0;

  return (
    <Stack gap="lg">
      <PageHeader title="Історія плат" description="Усе, що відбувалося з платою: прошивка, коробка, заміни, замовлення" />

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
              onFocus={(event) => event.currentTarget.select()}
              inputMode={mode === 'tracking' ? 'numeric' : 'text'}
              autoFocus
              style={{ flex: 1, minWidth: 220 }}
              size="md"
            />
            <Button type="submit" size="md" loading={history.isFetching}>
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
      ) : history.error ? (
        <Text c="red">{(history.error as Error).message}</Text>
      ) : nothing ? (
        <EmptyState icon={<IconSearch size={28} color="var(--mantine-color-dimmed)" />} text="Нічого не знайдено" />
      ) : (
        <Stack gap="lg">
          {(replacements.data ?? []).length > 0 && (
            <Replacements
              items={replacements.data!}
              onOpen={(serial) => open({ mode: 'serial', value: serial })}
            />
          )}

          {selected ? (
            <Grid gutter="lg" align="stretch">
              <Grid.Col span={{ base: 12, lg: 7 }}>
                <BoardCard board={selected} onOpenOrder={(value) => open({ mode: 'tracking', value })} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, lg: 5 }}>
                {selected.registrationType?.toUpperCase() !== 'REWORK' && (
                  <BoxCard serial={selected.serialNumber} onOpen={(serial) => open({ mode: 'serial', value: serial })} />
                )}
              </Grid.Col>
            </Grid>
          ) : (
            items[0] && <OrderCard board={items[0]} count={items.length} />
          )}

          {others.length > 0 && (
            <Stack gap="xs">
              <Title order={4}>{selected ? 'Інші плати цієї посилки' : 'Плати посилки'}</Title>
              <BoardsTable boards={others} onOpen={(serial) => open({ mode: 'serial', value: serial })} />
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  );
}

const isOk = (result: string | null | undefined) => {
  const value = String(result ?? '').toUpperCase();
  return value.includes('OK') || value === 'SUCCESS';
};

function BoardCard({ board, onOpenOrder }: { board: BoardHistory; onOpenOrder: (ttn: string) => void }) {
  return (
    <Card withBorder padding="lg" radius="lg" h="100%">
      <Group justify="space-between" mb="md" wrap="nowrap" align="flex-start">
        <Stack gap={0}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Плата
          </Text>
          <Title order={3} ff="monospace">
            {board.serialNumber}
          </Title>
          <Text size="sm" c="dimmed">
            {board.productName ?? 'Продукт не вказано'}
          </Text>
        </Stack>
        <Badge size="lg" color={isOk(board.flashResult) ? 'teal' : 'red'} variant="light" tt="none">
          {board.flashResult ?? board.registrationType ?? '—'}
        </Badge>
      </Group>

      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm" mb="md">
        <Info label="Прошивка" value={board.firmwareName} />
        <Info label="Мікроконтролер" value={mcuType(board.mcuName) ?? board.mcuName} />
        <Info label="Станція" value={board.stationName} />
        <Info label="Прошито" value={formatDateTime(board.flashedAt)} />
        <Info label="Коробка" value={board.boxId} />
        <Info label="Тип" value={board.registrationType === 'REWORK' ? 'Переробка' : 'Нова плата'} />
      </SimpleGrid>

      {board.orderRequestId && (
        <Card withBorder radius="md" padding="sm" mb="md" bg="var(--mantine-color-default-hover)">
          <Group justify="space-between" gap="xs">
            <Group gap="xs">
              <Text size="sm">Замовлення</Text>
              {board.trackingNumberIn ? (
                <Anchor
                  component="button"
                  type="button"
                  size="sm"
                  fw={700}
                  ff="monospace"
                  onClick={() => onOpenOrder(String(board.trackingNumberIn))}
                >
                  №{board.trackingNumberIn}
                </Anchor>
              ) : (
                <Text size="sm" fw={700}>
                  №{board.orderRequestId}
                </Text>
              )}
              {board.orderStatus && <OrderStatusBadge status={board.orderStatus} />}
            </Group>
            {board.trackingNumberOut && (
              <Text size="sm" c="dimmed">
                ТТН назад: <Text span ff="monospace">{board.trackingNumberOut}</Text>
              </Text>
            )}
          </Group>
        </Card>
      )}

      <Operations board={board} />
    </Card>
  );
}

/** A search by waybill: the order the boards belong to. */
function OrderCard({ board, count }: { board: BoardHistory; count: number }) {
  return (
    <Card withBorder padding="lg" radius="lg">
      <Group justify="space-between" mb="md" align="flex-start">
        <Stack gap={0}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Замовлення
          </Text>
          <Title order={3} ff="monospace">
            №{board.trackingNumberIn ?? board.orderRequestId}
          </Title>
          <Text size="sm" c="dimmed">
            {board.productName ?? 'Продукт не вказано'} · {count} плат
          </Text>
        </Stack>
        <Stack gap={4} align="flex-end">
          {board.orderStatus && <OrderStatusBadge status={board.orderStatus} />}
          {board.trackingNumberOut && (
            <Text size="sm" c="dimmed">
              ТТН назад: <Text span ff="monospace">{board.trackingNumberOut}</Text>
            </Text>
          )}
        </Stack>
      </Group>
      <Operations board={board} title="Операції посилки" />
    </Card>
  );
}

function Operations({ board, title = 'Операції' }: { board: BoardHistory; title?: string }) {
  if (!board.operations?.length) return null;
  return (
    <>
      <Text size="sm" fw={600} mb="xs">
        {title}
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
  );
}

/** The box (box report of the flashing station) the board was packed in. */
function BoxCard({ serial, onOpen }: { serial: string; onOpen: (serial: string) => void }) {
  const boxes = useQuery({
    queryKey: ['boxes', 'of', serial],
    queryFn: () => boardsApi.boxesOf(serial),
  });
  // The latest box wins: a board re-flashed later is packed again.
  const box: BoxReport | undefined = boxes.data?.[boxes.data.length - 1];

  if (boxes.isLoading) return <Card withBorder radius="lg" padding="lg" h="100%" />;
  if (!box) {
    return (
      <Card withBorder radius="lg" padding="lg" h="100%">
        <Group gap="xs" c="dimmed">
          <IconBox size={18} />
          <Text size="sm">Плата не входить до жодного звіту коробки</Text>
        </Group>
      </Card>
    );
  }

  const serials = box.serialNumbers ?? [];
  const first = box.firstSerial || serials[0];
  const last = box.lastSerial || serials[serials.length - 1];

  return (
    <Card withBorder radius="lg" padding="lg" h="100%">
      <Group justify="space-between" mb="md" align="flex-start">
        <Stack gap={0}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Коробка
          </Text>
          <Title order={3}>№{box.boxNumber}</Title>
        </Stack>
        <Badge variant="light" color="gray" size="lg" tt="none" leftSection={<IconBox size={14} />}>
          {serials.length || box.quantity || 0} плат
        </Badge>
      </Group>
      <SimpleGrid cols={2} spacing="sm" mb="md">
        <Info label="Діапазон" value={first && last && first !== last ? `${first} — ${last}` : first} mono />
        <Info label="Прошивка" value={box.firmwareName} />
        <Info label="Хто прошивав" value={box.performedBy} />
        <Info label="Час" value={formatDateTime(box.createdAt)} />
        {box.stationName && <Info label="Станція" value={box.stationName} />}
      </SimpleGrid>
      {serials.length > 1 && (
        <ScrollArea.Autosize mah={180} type="auto" offsetScrollbars>
          <Group gap={6}>
            {serials.map((value) =>
              same(value, serial) ? (
                <Badge key={value} variant="filled" radius="sm" tt="none" ff="monospace">
                  {value}
                </Badge>
              ) : (
                <Badge
                  key={value}
                  variant="default"
                  radius="sm"
                  tt="none"
                  ff="monospace"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpen(value)}
                >
                  {value}
                </Badge>
              ),
            )}
          </Group>
        </ScrollArea.Autosize>
      )}
    </Card>
  );
}

function Replacements({ items, onOpen }: { items: BoardReplacement[]; onOpen: (serial: string) => void }) {
  const serial = (value: string) => (
    <Anchor component="button" type="button" size="sm" fw={600} ff="monospace" onClick={() => onOpen(value)}>
      {value}
    </Anchor>
  );
  return (
    <Card withBorder radius="lg" padding="lg" style={{ borderColor: 'var(--mantine-color-orange-4)' }}>
      <Group gap="xs" mb="sm">
        <IconReplace size={18} color="var(--mantine-color-orange-6)" />
        <Title order={4}>Заміни плати</Title>
        <Badge color="orange" variant="light" circle>
          {items.length}
        </Badge>
      </Group>
      <ScrollArea type="auto">
        <Table verticalSpacing="xs" highlightOnHover miw={640}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Дата</Table.Th>
              <Table.Th>Плата</Table.Th>
              <Table.Th>MCU</Table.Th>
              <Table.Th>Коробка</Table.Th>
              <Table.Th>Хто</Table.Th>
              <Table.Th>Станція</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((item, index) => (
              <Table.Tr key={`${item.oldSerial}-${item.newSerial}-${index}`}>
                <Table.Td>{formatDateTime(item.createdAt)}</Table.Td>
                <Table.Td>
                  <Group gap={6} wrap="nowrap">
                    {serial(item.oldSerial)}
                    <IconArrowRight size={14} color="var(--mantine-color-dimmed)" />
                    {serial(item.newSerial)}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Text size="xs" ff="monospace" c="dimmed">
                    {item.oldMcuId || '—'} → {item.newMcuId || '—'}
                  </Text>
                </Table.Td>
                <Table.Td>{item.boxNumber ?? '—'}</Table.Td>
                <Table.Td>{item.performedBy || '—'}</Table.Td>
                <Table.Td>{item.stationName || '—'}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </Card>
  );
}

function BoardsTable({ boards, onOpen }: { boards: BoardHistory[]; onOpen: (serial: string) => void }) {
  const columns: Column<BoardHistory>[] = [
    {
      key: 'serialNumber',
      label: 'Серійний номер',
      hideOnMobile: true,
      render: (board) => (
        <Anchor component="button" type="button" size="sm" fw={600} ff="monospace" onClick={() => onOpen(board.serialNumber)}>
          {board.serialNumber}
        </Anchor>
      ),
    },
    { key: 'firmwareName', label: 'Прошивка', value: (board) => board.firmwareName ?? board.firmwarePath },
    { key: 'mcuName', label: 'MCU', hideOnMobile: true, value: (board) => mcuType(board.mcuName) ?? board.mcuName },
    { key: 'stationName', label: 'Станція', hideOnMobile: true },
    { key: 'flashedAt', label: 'Прошито', render: (board) => formatDateTime(board.flashedAt) },
    {
      key: 'flashResult',
      label: 'Результат',
      render: (board) => (
        <Badge variant="light" color={isOk(board.flashResult) ? 'teal' : 'red'} tt="none">
          {board.flashResult ?? '—'}
        </Badge>
      ),
    },
  ];
  return (
    <DataTable
      rows={boards}
      columns={columns}
      rowKey={(board) => `${board.serialNumber}-${board.flashedAt}`}
      cardTitle={(board) => (
        <Anchor component="button" type="button" fw={700} ff="monospace" onClick={() => onOpen(board.serialNumber)}>
          {board.serialNumber}
        </Anchor>
      )}
      initialSort={{ key: 'serialNumber', direction: 'asc' }}
      searchPlaceholder="Серійний номер, прошивка"
    />
  );
}

function Info({ label, value, mono }: { label: string; value: unknown; mono?: boolean }) {
  return (
    <Stack gap={0} miw={0}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500} ff={mono ? 'monospace' : undefined} truncate>
        {value === null || value === undefined || value === '' ? '—' : String(value)}
      </Text>
    </Stack>
  );
}
