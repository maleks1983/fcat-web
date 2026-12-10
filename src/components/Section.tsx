import type { ReactNode } from 'react';
import { ActionIcon, Badge, Card, Center, Collapse, Group, Stack, Text, ThemeIcon, Title, UnstyledButton } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { IconChevronDown } from '@tabler/icons-react';
import { WORK_KINDS, type WorkKind } from '../lib/workKind';

export function Section({
  title,
  count,
  action,
  kind,
  collapseKey,
  children,
}: {
  /** Given → a click on the title folds the section; the choice is remembered under this key. */
  collapseKey?: string;
  title: string;
  /** Main production or rework: the section gets that kind's colour bar and icon. */
  kind?: WorkKind;
  count?: number | string;
  /** Shown at the right of the title, e.g. a link to the full page. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const look = kind && WORK_KINDS[kind];
  const [collapsed, setCollapsed] = useLocalStorage<boolean>({
    key: `fcat.section.${collapseKey ?? ''}`,
    defaultValue: false,
    getInitialValueInEffect: false,
  });
  const folded = Boolean(collapseKey) && collapsed;
  const toggle = () => setCollapsed((value) => !value);
  const heading = (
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
  );
  const body = (
    <Stack gap={folded ? 0 : 'sm'}>
      <Group gap="xs" justify="space-between" wrap="nowrap">
        {collapseKey ? (
          <UnstyledButton onClick={toggle} aria-expanded={!folded} style={{ minWidth: 0 }}>
            {heading}
          </UnstyledButton>
        ) : (
          heading
        )}
        <Group gap={4} wrap="nowrap">
          {!folded && action}
          {collapseKey && (
            <ActionIcon
              variant="subtle"
              color={look?.color ?? 'gray'}
              onClick={toggle}
              aria-label={folded ? 'Розгорнути' : 'Згорнути'}
            >
              <IconChevronDown
                size={18}
                style={{ transform: folded ? 'rotate(-90deg)' : undefined, transition: 'transform 150ms ease' }}
              />
            </ActionIcon>
          )}
        </Group>
      </Group>
      {collapseKey ? <Collapse in={!folded}>{children}</Collapse> : children}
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
