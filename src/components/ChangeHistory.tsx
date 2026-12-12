import { useQuery } from '@tanstack/react-query';
import { Badge, Group, Loader, Stack, Text, Timeline } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { auditApi } from '../api/endpoints';
import type { AuditEntry } from '../api/types';
import { auditAction, auditEntity, auditFields } from '../lib/audit';
import { formatDateTime } from '../lib/format';

export function AuditFields({ entry, max = 6 }: { entry: AuditEntry; max?: number }) {
  const fields = auditFields(entry.body);
  if (!fields.length) return null;
  return (
    <Text size="xs" c="dimmed" lineClamp={3}>
      {fields
        .slice(0, max)
        .map((f) => (f.name ? `${f.name}: ${f.value}` : f.value))
        .join(' · ')}
      {fields.length > max ? ` · ще ${fields.length - max}` : ''}
    </Text>
  );
}

/** Who changed this record and when (the last 90 days), newest first. */
export function ChangeHistory({ entity, entityId }: { entity: string; entityId: number }) {
  const history = useQuery({
    queryKey: ['audit', entity, entityId],
    queryFn: () =>
      auditApi.list({ entity, entityId, from: dayjs().subtract(90, 'day').format('YYYY-MM-DD'), limit: 50 }),
  });
  return (
    <Stack gap="xs">
      <Group gap={6}>
        <IconHistory size={16} />
        <Text size="sm" fw={600}>
          Історія змін
        </Text>
      </Group>
      {history.isLoading ? (
        <Loader size="sm" />
      ) : !history.data?.length ? (
        <Text size="sm" c="dimmed">
          Змін за 90 днів не записано
        </Text>
      ) : (
        <Timeline bulletSize={10} lineWidth={2}>
          {history.data.map((entry) => (
            <Timeline.Item key={entry.id}>
              <Group gap={6}>
                <Text size="sm" fw={600}>
                  {auditAction(entry.action)}
                </Text>
                {entry.entity !== entity && (
                  <Badge size="xs" variant="light" color="gray" tt="none">
                    {auditEntity(entry.entity)}
                  </Badge>
                )}
                <Text size="xs" c="dimmed">
                  {formatDateTime(entry.at)} · {entry.userName ?? entry.username ?? '—'}
                </Text>
              </Group>
              <AuditFields entry={entry} />
            </Timeline.Item>
          ))}
        </Timeline>
      )}
    </Stack>
  );
}
