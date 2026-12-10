import type { ReactNode } from 'react';
import { Badge, Card, Center, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { WORK_KINDS, type WorkKind } from '../lib/workKind';

export function Section({
  title,
  count,
  action,
  kind,
  children,
}: {
  title: string;
  /** Main production or rework: the section gets that kind's colour bar and icon. */
  kind?: WorkKind;
  count?: number | string;
  /** Shown at the right of the title, e.g. a link to the full page. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const look = kind && WORK_KINDS[kind];
  const body = (
    <Stack gap="sm">
      <Group gap="xs" justify="space-between">
        <Group gap="xs">
          {look && (
            <ThemeIcon variant="light" color={look.color} size="lg" radius="md">
              {look.icon(20)}
            </ThemeIcon>
          )}
          <Title order={4} style={look ? { color: `light-dark(var(--mantine-color-${look.color}-8), var(--mantine-color-${look.color}-3))` } : undefined}>
            {title}
          </Title>
          {count !== undefined && (
            <Badge variant="light" color={look?.color ?? 'gray'} circle={typeof count === 'number' && count < 10} tt="none">
              {count}
            </Badge>
          )}
        </Group>
        {action}
      </Group>
      {children}
    </Stack>
  );
  if (!look) return body;
  return (
    <Card
      withBorder
      radius="lg"
      padding="md"
      style={{
        borderLeft: `5px solid var(--mantine-color-${look.color}-filled)`,
        background: `light-dark(var(--mantine-color-${look.color}-0), rgba(0, 0, 0, 0.12))`,
      }}
    >
      {body}
    </Card>
  );
}

export function EmptyState({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <Card withBorder radius="lg" padding="xl">
      <Center>
        <Stack align="center" gap={6}>
          {icon}
          <Text c="dimmed" size="sm" ta="center">
            {text}
          </Text>
        </Stack>
      </Center>
    </Card>
  );
}
