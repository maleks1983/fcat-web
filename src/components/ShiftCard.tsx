import { useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconClockPlay, IconClockStop, IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { keys, shiftsApi } from '../api/endpoints';
import { formatDateTime } from '../lib/format';
import { useAction } from '../lib/mutations';

/**
 * The user's own working time, as in fcat. The shift opens by itself when the user comes to the
 * site (useAutoShift). It is closed with the button, or, if nobody closes it, by the server at the
 * end of the day. The open button is there only if the shift is not open (say, an admin closed it).
 */
export function ShiftCard() {
  const shift = useQuery({ queryKey: keys.shifts('my-active'), queryFn: shiftsApi.myActive });
  const start = useAction(() => shiftsApi.startMy(), { invalidate: [['shifts']], success: 'Зміну відкрито' });
  const finish = useAction(() => shiftsApi.completeMy(), {
    invalidate: [['shifts'], ['journal']],
    success: 'Зміну закрито',
  });

  if (shift.isLoading) return <Skeleton height={96} radius="lg" />;

  const active = shift.data;

  return (
    <Card withBorder radius="lg" padding="md">
      <Group justify="space-between" wrap="wrap" gap="md">
        <Group gap="md" wrap="nowrap">
          <ThemeIcon size={48} radius="md" variant="light" color={active ? 'teal' : 'gray'}>
            {active ? <IconClockPlay size={26} /> : <IconClockStop size={26} />}
          </ThemeIcon>
          <Stack gap={0}>
            <Text fw={700} fz="lg">
              Робочий час
            </Text>
            {active ? (
              <>
                <Text size="sm">Початок: {formatDateTime(active.startedAt)}</Text>
                <Text size="xs" c="dimmed">
                  Якщо не закрити, закриється автоматично в кінці дня
                </Text>
              </>
            ) : (
              <Text size="sm" c="dimmed">
                Роботу ще не розпочато
              </Text>
            )}
          </Stack>
        </Group>
        {active ? (
          <Button
            size="md"
            leftSection={<IconPlayerStopFilled size={16} />}
            loading={finish.pending}
            onClick={() => finish.run(undefined).catch(() => undefined)}
          >
            Закрити зміну
          </Button>
        ) : (
          <Button
            color="teal"
            size="md"
            leftSection={<IconPlayerPlayFilled size={16} />}
            loading={start.pending}
            onClick={() => start.run(undefined).catch(() => undefined)}
          >
            Відкрити зміну
          </Button>
        )}
      </Group>
    </Card>
  );
}
