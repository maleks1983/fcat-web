import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconClockPlay, IconClockStop } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { keys, shiftsApi } from '../api/endpoints';
import { confirmAction } from '../lib/notify';
import { formatTime } from '../lib/format';
import { useAction } from '../lib/mutations';

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** The worker's own shift: a live timer and one big button to start or finish it. */
export function ShiftCard() {
  const shift = useQuery({ queryKey: keys.shifts('my-active'), queryFn: shiftsApi.myActive });
  const now = useNow(1000);

  const start = useAction(() => shiftsApi.startMy(), { invalidate: [['shifts']], success: 'Зміну розпочато' });
  const finish = useAction(() => shiftsApi.completeMy(), {
    invalidate: [['shifts'], ['journal']],
    success: 'Зміну завершено',
  });

  if (shift.isLoading) return <Skeleton height={96} radius="lg" />;

  const active = shift.data;
  const elapsed = active?.startedAt ? (now - dayjs(active.startedAt).valueOf()) / 1000 : 0;

  return (
    <Card withBorder radius="lg" padding="md">
      <Group justify="space-between" wrap="nowrap">
        <Group gap="md" wrap="nowrap">
          <ThemeIcon size={48} radius="md" variant="light" color={active ? 'teal' : 'gray'}>
            {active ? <IconClockPlay size={26} /> : <IconClockStop size={26} />}
          </ThemeIcon>
          <Stack gap={0}>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Робоча зміна
            </Text>
            {active ? (
              <>
                <Text fz={26} fw={800} ff="monospace" lh={1.2}>
                  {clock(elapsed)}
                </Text>
                <Text size="xs" c="dimmed">
                  з {formatTime(active.startedAt)}
                </Text>
              </>
            ) : (
              <Text fw={600}>Не розпочата</Text>
            )}
          </Stack>
        </Group>
        {active ? (
          <Button
            color="red"
            variant="light"
            size="md"
            loading={finish.pending}
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Завершити зміну?',
                message: `Відпрацьовано ${clock(elapsed)}.`,
                confirmLabel: 'Завершити',
              });
              if (ok) finish.run(undefined).catch(() => undefined);
            }}
          >
            Завершити
          </Button>
        ) : (
          <Button
            color="teal"
            size="md"
            loading={start.pending}
            onClick={() => start.run(undefined).catch(() => undefined)}
          >
            Почати
          </Button>
        )}
      </Group>
    </Card>
  );
}
