import { Group, Text } from '@mantine/core';
import { IconMessage2 } from '@tabler/icons-react';

/**
 * A comment on an order or a task: bold, in the text colour and with an orange mark,
 * so it is not missed among the dimmed details. lines = 0 shows it whole.
 */
export function Comment({ text, lines = 2, maw }: { text: string; lines?: number; maw?: number }) {
  return (
    <Group gap={6} wrap="nowrap" align="flex-start" maw={maw}>
      <IconMessage2 size={16} style={{ flex: 'none', marginTop: 2 }} color="var(--mantine-color-orange-6)" />
      <Text size="sm" fw={700} lineClamp={lines || undefined} title={text} style={{ whiteSpace: 'pre-line' }}>
        {text}
      </Text>
    </Group>
  );
}
