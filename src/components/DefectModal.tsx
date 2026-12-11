import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, Modal, NumberInput, Select, Stack, Text, Textarea } from '@mantine/core';
import { keys, qualityApi } from '../api/endpoints';
import type { DatePlan } from '../api/types';
import { useAction } from '../lib/mutations';

/**
 * A worker marks defective boards of their task: why and how many. It is for the quality
 * statistics; the task's quantity does not change.
 */
export function DefectModal({ plan, onClose }: { plan: DatePlan; onClose: () => void }) {
  const reasons = useQuery({ queryKey: keys.quality('reasons'), queryFn: qualityApi.reasons, staleTime: 60_000 });
  const [reasonId, setReasonId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [note, setNote] = useState('');
  const save = useAction(qualityApi.record, { invalidate: [keys.qualityAll], success: 'Брак записано' });
  const options = (reasons.data ?? [])
    .filter((reason) => reason.active)
    .map((reason) => ({ value: String(reason.id), label: reason.name }));

  return (
    <Modal opened onClose={onClose} title="Позначити брак" radius="lg">
      <Stack>
        <Text size="sm" c="dimmed">
          {plan.productName ?? 'Без продукту'}
          {plan.operationName ? ` · ${plan.operationName}` : ''}. Кількість у завданні не зміниться: це запис для
          статистики якості.
        </Text>
        <Select
          label="Причина"
          withAsterisk
          data={options}
          value={reasonId}
          onChange={setReasonId}
          searchable
          nothingFoundMessage="Немає такої причини"
        />
        <NumberInput
          label="Скільки плат"
          withAsterisk
          min={1}
          allowDecimal={false}
          value={quantity}
          onChange={(value) => setQuantity(typeof value === 'number' ? value : '')}
        />
        <Textarea label="Примітка" autosize minRows={2} value={note} onChange={(e) => setNote(e.currentTarget.value)} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            color="red"
            disabled={!reasonId || !(Number(quantity) > 0)}
            loading={save.pending}
            onClick={() =>
              save
                .run({ datePlanId: plan.id, reasonId: Number(reasonId), quantity: Number(quantity), note: note.trim() || null })
                .then(onClose)
                .catch(() => undefined)
            }
          >
            Записати брак
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
