import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ActionIcon, Badge, Group, Stack, Text, ThemeIcon, Title, Tooltip } from '@mantine/core';
import { IconPencil, IconTrash } from '@tabler/icons-react';
import type { OrderStatus } from '../api/types';
import { WORK_KINDS, type WorkKind } from '../lib/workKind';
import {
  ORDER_STATUS_COLORS,
  WORK_COLORS,
  orderStatusLabel,
  workLabel,
} from '../lib/labels';

export function PageHeader({
  title,
  description,
  actions,
  kind,
}: {
  title: string;
  /** Main production or rework: the title gets that kind's icon and colour. */
  kind?: WorkKind;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Group justify="space-between" align="flex-end" mb="lg" gap="sm" wrap="wrap">
      <Stack gap={2}>
        <Group gap="sm" wrap="nowrap">
          {kind && (
            <ThemeIcon variant="light" color={WORK_KINDS[kind].color} size={40} radius="md">
              {WORK_KINDS[kind].icon(24)}
            </ThemeIcon>
          )}
          <Title order={2} fz={{ base: 22, sm: 26 }}>
            {title}
          </Title>
        </Group>
        {description && (
          <Text c="dimmed" size="sm">
            {description}
          </Text>
        )}
      </Stack>
      {actions && <Group gap="sm">{actions}</Group>}
    </Group>
  );
}

export function OrderStatusBadge({
  status,
  active,
}: {
  status: OrderStatus | string | null | undefined;
  active?: string | null;
}) {
  const color = active ? 'slate' : ORDER_STATUS_COLORS[status as OrderStatus] ?? 'gray';
  return (
    <Badge color={color} variant={active ? 'filled' : 'light'} radius="sm" tt="none">
      {orderStatusLabel(status, active)}
    </Badge>
  );
}

export function WorkBadge({ status }: { status: string | null | undefined }) {
  return (
    <Badge color={WORK_COLORS[status ?? ''] ?? 'gray'} variant="light" radius="sm" tt="none">
      {workLabel(status)}
    </Badge>
  );
}

export function RowActions({
  onEdit,
  onDelete,
  children,
}: {
  onEdit?: () => void;
  onDelete?: () => void;
  children?: ReactNode;
}) {
  return (
    <>
      {children}
      {onEdit && (
        <Tooltip label="Редагувати">
          <ActionIcon variant="subtle" onClick={onEdit} aria-label="Редагувати">
            <IconPencil size={18} />
          </ActionIcon>
        </Tooltip>
      )}
      {onDelete && (
        <Tooltip label="Видалити">
          <ActionIcon variant="subtle" color="red" onClick={onDelete} aria-label="Видалити">
            <IconTrash size={18} />
          </ActionIcon>
        </Tooltip>
      )}
    </>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  color = 'slate',
  to,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  color?: string;
  /** Page the card opens: the details behind the number. */
  to?: string;
}) {
  const style = {
    border: '1px solid var(--mantine-color-default-border)',
    borderRadius: 'var(--mantine-radius-lg)',
    background: 'var(--mantine-color-body)',
    color: 'inherit',
    textDecoration: 'none',
  };
  const linkProps = to ? { component: Link, to, className: 'stat-card-link' } : {};
  return (
    <Group gap="md" wrap="nowrap" p="md" style={style} {...(linkProps as object)}>
      {icon && (
        <ActionIcon size={44} radius="md" variant="light" color={color} component="div">
          {icon}
        </ActionIcon>
      )}
      <Stack gap={0} style={{ minWidth: 0 }}>
        <Text size="xs" c="dimmed" tt="uppercase" fw={600} lts={0.3}>
          {label}
        </Text>
        <Text fz={24} fw={700} lh={1.2}>
          {value}
        </Text>
        {hint && (
          <Text size="xs" c="dimmed">
            {hint}
          </Text>
        )}
      </Stack>
    </Group>
  );
}
