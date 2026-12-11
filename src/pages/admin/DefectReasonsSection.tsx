import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, TextInput } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { keys, qualityApi } from '../../api/endpoints';
import type { DefectReason } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';

/**
 * «Причини браку»: what workers pick when they mark defects and what the admin gives a board
 * replacement. A used reason cannot be deleted (old records keep it): switch it off instead.
 */
export function DefectReasonsSection() {
  const reasons = useQuery({ queryKey: keys.quality('reasons'), queryFn: qualityApi.reasons });
  const [name, setName] = useState('');
  const invalidate = [keys.qualityAll];
  const create = useAction(qualityApi.createReason, { invalidate, success: 'Причину додано' });
  const update = useAction(({ row, patch }: { row: DefectReason; patch: Partial<DefectReason> }) =>
    qualityApi.updateReason(row.id, {
      name: patch.name ?? row.name,
      active: patch.active ?? row.active,
      position: patch.position ?? row.position,
    }), { invalidate, success: 'Збережено' });
  const remove = useDelete(qualityApi.removeReason, { invalidate, what: 'причину браку' });

  const columns: Column<DefectReason>[] = [
    { key: 'position', label: '№', align: 'right', searchable: false, editor: { type: 'number', min: 0 } },
    { key: 'name', label: 'Причина', editor: { type: 'text' } },
    {
      key: 'active',
      label: 'Пропонувати',
      searchable: false,
      editor: { type: 'boolean' },
      render: (row) =>
        row.active ? (
          <Badge color="green" variant="light" tt="none">так</Badge>
        ) : (
          <Badge color="gray" variant="light" tt="none">вимкнено</Badge>
        ),
    },
  ];

  const add = () =>
    create
      .run({ name: name.trim(), position: (reasons.data ?? []).reduce((max, r) => Math.max(max, r.position), 0) + 1 })
      .then(() => setName(''))
      .catch(() => undefined);

  return (
    <DataTable
      rows={reasons.data}
      loading={reasons.isLoading}
      error={reasons.error}
      columns={columns}
      rowKey={(row) => row.id}
      initialSort={{ key: 'position', direction: 'asc' }}
      onCellSave={(row, key, value) => update.run({ row, patch: { [key]: value } }).then(() => undefined)}
      rowActions={(row) =>
        row.used ? null : <RowActions onDelete={() => remove(row.id, row.name)} />
      }
      toolbar={
        <Group gap="xs" wrap="nowrap">
          <TextInput
            placeholder="Нова причина"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            onKeyDown={(e) => e.key === 'Enter' && name.trim() && add()}
          />
          <Button leftSection={<IconPlus size={16} />} disabled={!name.trim()} loading={create.pending} onClick={add}>
            Додати
          </Button>
        </Group>
      }
    />
  );
}
