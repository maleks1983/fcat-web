import { Badge, SegmentedControl, SimpleGrid, Stack, Text, Tooltip } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconAlarm, IconFlame } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { Priority } from '../api/types';
import { formatDate } from '../lib/format';
import { PRIORITIES, daysLeft } from '../lib/priority';

/** «Терміново» / «Високий»; nothing for a normal priority. */
export function PriorityBadge({ priority, size = 'sm' }: { priority: Priority | null | undefined; size?: 'xs' | 'sm' }) {
  const meta = PRIORITIES.find((p) => p.value === priority);
  if (!meta || meta.value === 'NORMAL') return null;
  return (
    <Badge size={size} color={meta.color} variant="filled" tt="none" leftSection={<IconFlame size={12} />}>
      {meta.label}
    </Badge>
  );
}

/**
 * The deadline: red when overdue, orange today or tomorrow, grey otherwise. Done work shows
 * nothing, since its deadline no longer matters.
 */
export function DueBadge({
  dueDate,
  done = false,
  size = 'sm',
}: {
  dueDate: string | null | undefined;
  done?: boolean;
  size?: 'xs' | 'sm';
}) {
  const left = daysLeft(dueDate);
  if (left === null || done) return null;
  const color = left < 0 ? 'red' : left <= 1 ? 'orange' : 'gray';
  const text =
    left < 0
      ? `Прострочено на ${-left} дн`
      : left === 0
        ? 'Термін сьогодні'
        : left === 1
          ? 'Термін завтра'
          : `До ${formatDate(dueDate)}`;
  return (
    <Tooltip label={`Термін: ${formatDate(dueDate)}`}>
      <Badge size={size} color={color} variant={left < 0 ? "filled" : "light"} tt="none" leftSection={<IconAlarm size={12} />}>
        {text}
      </Badge>
    </Tooltip>
  );
}

/** Deadline and priority inputs, the same in every form. */
export function DeadlineFields({
  dueDate,
  onDueDateChange,
  priority,
  onPriorityChange,
  dueDescription,
}: {
  dueDate: Date | null;
  onDueDateChange: (value: Date | null) => void;
  priority: Priority;
  onPriorityChange: (value: Priority) => void;
  dueDescription?: string;
}) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }}>
      <DateInput
        label="Термін"
        description={dueDescription ?? 'До якої дати треба зробити'}
        valueFormat="DD.MM.YYYY"
        clearable
        value={dueDate}
        onChange={(value) => onDueDateChange(value ? dayjs(value).toDate() : null)}
      />
      <Stack gap={4}>
        <Text size="sm" fw={500}>
          Пріоритет
        </Text>
        <Text size="xs" c="dimmed">
          Термінові працівники бачать першими
        </Text>
        <SegmentedControl
          size="xs"
          value={priority}
          onChange={(value) => onPriorityChange(value as Priority)}
          data={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))}
        />
      </Stack>
    </SimpleGrid>
  );
}
