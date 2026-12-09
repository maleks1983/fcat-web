import { useState } from 'react';
import {
  ActionIcon,
  Button,
  CloseButton,
  Group,
  Paper,
  Popover,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { DatePicker } from '@mantine/dates';
import { IconCalendar, IconExternalLink } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { Order } from '../../api/types';
import { inGroup } from './orderGroups';
import type { DateField, Group4, Period } from './orderGroups';
import { novaPoshtaUrl } from '../../lib/novaPoshta';

const TILES: { key: Group4; label: string; color: string }[] = [
  { key: 'working', label: 'В роботі зараз', color: 'slate' },
  { key: 'queue', label: 'Очікують кастомізації', color: 'orange' },
  { key: 'toShip', label: 'До відправки', color: 'pink' },
  { key: 'month', label: 'Виконано цього місяця', color: 'teal' },
];

export function OrderTiles({
  orders,
  value,
  onChange,
}: {
  orders: Order[];
  value: Group4 | null;
  onChange: (value: Group4 | null) => void;
}) {
  return (
    <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm" mb="md">
      {TILES.map((tile) => {
        const list = orders.filter(inGroup[tile.key]);
        const quantity = list.reduce((sum, o) => sum + (o.quantity ?? 0), 0);
        const active = value === tile.key;
        return (
          <UnstyledButton key={tile.key} onClick={() => onChange(active ? null : tile.key)}>
            <Paper
              withBorder
              radius="md"
              p="sm"
              style={{
                borderColor: active ? `var(--mantine-color-${tile.color}-5)` : undefined,
                background: active ? `var(--mantine-color-${tile.color}-light)` : undefined,
                borderLeft: `3px solid var(--mantine-color-${tile.color}-5)`,
              }}
            >
              <Text size="xs" c="dimmed">
                {tile.label}
              </Text>
              <Group gap={6} align="baseline">
                <Text size="xl" fw={700}>
                  {quantity}
                </Text>
                <Text size="sm" c="dimmed">
                  шт · {list.length} посил.
                </Text>
              </Group>
            </Paper>
          </UnstyledButton>
        );
      })}
    </SimpleGrid>
  );
}

const FIELDS: { value: DateField; label: string }[] = [
  { value: 'shipmentDate', label: 'Відправлено нам' },
  { value: 'receivedDate', label: 'Отримано' },
  { value: 'startWorkDate', label: 'В роботі' },
  { value: 'returnShipmentDate', label: 'Відправлено клієнту' },
];

/** "Dates" button: which date of the order, and a range of days. */
export function PeriodFilter({ value, onChange }: { value: Period | null; onChange: (value: Period | null) => void }) {
  const [opened, setOpened] = useState(false);
  const [field, setField] = useState<DateField>(value?.field ?? 'shipmentDate');
  const [range, setRange] = useState<[string | null, string | null]>([value?.from ?? null, value?.to ?? null]);

  const label = value
    ? `${FIELDS.find((f) => f.value === value.field)!.label}: ${dayjs(value.from).format('DD.MM')}${
        value.from === value.to ? '' : `–${dayjs(value.to).format('DD.MM')}`
      }`
    : 'Дати';

  const apply = (next: [string | null, string | null], nextField = field) => {
    setRange(next);
    if (next[0] && next[1]) {
      onChange({ field: nextField, from: next[0], to: next[1] });
      setOpened(false);
    }
  };

  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-end" shadow="md" withinPortal>
      <Popover.Target>
        <Button
          variant={value ? 'light' : 'default'}
          leftSection={<IconCalendar size={16} />}
          rightSection={
            value ? (
              <CloseButton
                size="xs"
                component="span"
                aria-label="Скинути дати"
                onClick={(event) => {
                  event.stopPropagation();
                  setRange([null, null]);
                  onChange(null);
                }}
              />
            ) : undefined
          }
          onClick={() => setOpened((current) => !current)}
        >
          {label}
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="sm">
          <SegmentedControl
            size="xs"
            value={field}
            onChange={(next) => {
              setField(next as DateField);
              if (value) onChange({ ...value, field: next as DateField });
            }}
            data={FIELDS}
          />
          <DatePicker type="range" allowSingleDateInRange value={range} onChange={(next) => apply(next)} />
          <Group justify="space-between">
            <Button
              variant="subtle"
              size="xs"
              onClick={() => apply([dayjs().startOf('month').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')])}
            >
              Цей місяць
            </Button>
            <Button
              variant="subtle"
              size="xs"
              onClick={() =>
                apply([dayjs().subtract(6, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')])
              }
            >
              7 днів
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

/** Small link to the Nova Poshta tracking page, next to a waybill. */
export function TrackLink({ ttn }: { ttn: number | null | undefined }) {
  const url = novaPoshtaUrl(ttn);
  if (!url) return null;
  return (
    <ActionIcon
      component="a"
      href={url}
      target="_blank"
      rel="noreferrer"
      variant="subtle"
      color="gray"
      size="sm"
      title="Відстежити на Новій пошті"
      onClick={(event) => event.stopPropagation()}
    >
      <IconExternalLink size={14} />
    </ActionIcon>
  );
}
