import { useState } from 'react';
import { ActionIcon, Badge, Checkbox, Group, Paper, Select, Stack, Text, Tooltip } from '@mantine/core';
import { IconGripVertical, IconLock, IconX } from '@tabler/icons-react';
import type { Operation } from '../api/types';
import type { ChainOperation } from '../lib/operationChain';
import { ROLE_LABELS } from '../lib/labels';

/**
 * The operations of a task in order: click a suggestion (the product's operations) or pick any
 * other from the reference to add, drag to reorder, × to remove, and tick the steps of a group.
 * Locked operations (boxes already went through them) cannot be removed or moved.
 */
export function OperationChainEditor({
  chosen,
  onChange,
  suggestions,
  allOperations,
  skippedSteps,
  onSkippedStepsChange,
  locked = [],
}: {
  chosen: ChainOperation[];
  onChange: (next: ChainOperation[]) => void;
  suggestions: Operation[];
  allOperations: Operation[];
  skippedSteps: number[];
  onSkippedStepsChange: (next: number[]) => void;
  locked?: number[];
}) {
  const [dragged, setDragged] = useState<number | null>(null);
  const stepsOf = (op: ChainOperation) => allOperations.filter((step) => step.parentId === op.id);
  const available = suggestions.filter((op) => op.parentId == null && !chosen.some((c) => c.id === op.id));
  const extraOptions = allOperations
    .filter(
      (op) =>
        op.parentId == null && !chosen.some((c) => c.id === op.id) && !suggestions.some((p) => p.id === op.id),
    )
    .map((op) => ({ value: String(op.id), label: op.name }));

  // Locked operations keep their order among themselves: a move that swaps two is ignored.
  const lockedOrder = (list: ChainOperation[]) => list.filter((op) => locked.includes(op.id)).map((op) => op.id);
  const move = (from: number, to: number) => {
    const next = [...chosen];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    if (lockedOrder(next).join() !== lockedOrder(chosen).join()) return false;
    onChange(next);
    return true;
  };

  return (
    <Stack gap={6}>
      {available.length > 0 && (
        <Group gap={6}>
          {available.map((op) => (
            <Badge
              key={op.id}
              variant="light"
              color="gray"
              tt="none"
              size="lg"
              style={{ cursor: 'pointer' }}
              onClick={() => onChange([...chosen, op])}
            >
              + {op.name}
            </Badge>
          ))}
        </Group>
      )}
      <Select
        placeholder="Додати іншу операцію з довідника"
        searchable
        data={extraOptions}
        value={null}
        onChange={(value) => {
          const op = allOperations.find((o) => String(o.id) === value);
          if (op) onChange([...chosen, op]);
        }}
        nothingFoundMessage="Операцію не знайдено"
      />
      {chosen.length > 0 && (
        <Stack gap={4}>
          {chosen.map((op, index) => {
            const isLocked = locked.includes(op.id);
            const role = op.workerRole ?? allOperations.find((o) => o.id === op.id)?.workerRole ?? 'OPERATOR';
            return (
              <Paper
                key={op.id}
                withBorder
                radius="md"
                px="xs"
                py={4}
                draggable
                onDragStart={() => setDragged(index)}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (dragged !== null && dragged !== index && move(dragged, index)) setDragged(index);
                }}
                onDragEnd={() => setDragged(null)}
                style={{ cursor: 'grab', opacity: dragged === index ? 0.5 : 1 }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="xs" wrap="nowrap">
                    <IconGripVertical size={16} color="var(--mantine-color-dimmed)" />
                    <Text size="sm" fw={600} w={20}>
                      {index + 1}.
                    </Text>
                    <Text size="sm">{op.name}</Text>
                    <Text size="xs" c="dimmed">
                      {ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role}
                    </Text>
                  </Group>
                  {isLocked ? (
                    <Tooltip label="Коробки вже пройшли або проходять цю операцію: її не можна прибрати">
                      <IconLock size={14} color="var(--mantine-color-dimmed)" />
                    </Tooltip>
                  ) : (
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label="Прибрати операцію"
                      onClick={() => onChange(chosen.filter((c) => c.id !== op.id))}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  )}
                </Group>
                {stepsOf(op).length > 0 && (
                  <Group gap="md" pl={52} pb={4} pt={2}>
                    {stepsOf(op).map((step) => (
                      <Checkbox
                        key={step.id}
                        size="xs"
                        label={step.name}
                        checked={!skippedSteps.includes(step.id)}
                        onChange={(event) => {
                          const on = event.currentTarget.checked;
                          onSkippedStepsChange(
                            on ? skippedSteps.filter((id) => id !== step.id) : [...skippedSteps, step.id],
                          );
                        }}
                      />
                    ))}
                  </Group>
                )}
              </Paper>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
