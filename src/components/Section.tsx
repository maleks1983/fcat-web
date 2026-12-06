import type { ReactNode } from 'react';
import { Badge, Card, Center, Group, Stack, Text, Title } from '@mantine/core';

export function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <Stack gap="sm">
      <Group gap="xs">
        <Title order={4}>{title}</Title>
        {count !== undefined && (
          <Badge variant="light" color="gray" circle={count < 10}>
            {count}
          </Badge>
        )}
      </Group>
      {children}
    </Stack>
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
