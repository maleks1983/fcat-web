import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, Modal, NumberInput, SimpleGrid, Stack, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { keys, operationsApi } from '../../api/endpoints';
import type { Operation, OperationSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { formatDuration } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';

const toSave = ({ id: _id, ...rest }: Operation): OperationSave => rest;

export function OperationsSection() {
  const query = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
  const [editing, setEditing] = useState<Operation | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: number; dto: OperationSave }) => operationsApi.update(id, dto),
    { invalidate: [keys.operations, keys.products], success: 'Збережено' },
  );
  const remove = useDelete(operationsApi.remove, {
    invalidate: [keys.operations, keys.products],
    what: 'операцію',
  });

  const columns: Column<Operation>[] = [
    { key: 'number', label: '№', width: 80, editor: { type: 'number', min: 0 } },
    { key: 'name', label: 'Назва', editor: { type: 'text' } },
    {
      key: 'standardSeconds',
      label: 'Норматив, сек',
      editor: { type: 'number', min: 0 },
      render: (op) => (
        <span>
          {op.standardSeconds ?? '—'}{' '}
          {op.standardSeconds ? (
            <Badge variant="default" size="xs" tt="none" ml={4}>
              {formatDuration(op.standardSeconds)}
            </Badge>
          ) : null}
        </span>
      ),
    },
    {
      key: 'coefficient',
      label: 'Коефіцієнт',
      editor: { type: 'number', min: 0, step: 0.1, decimalScale: 3 },
    },
    { key: 'active', label: 'Активна', editor: { type: 'boolean' } },
  ];

  return (
    <>
      <DataTable
        rows={query.data}
        loading={query.isLoading}
        error={query.error}
        columns={columns}
        rowKey={(op) => op.id}
        cardTitle={(op) => `${op.number ?? ''} ${op.name}`.trim()}
        initialSort={{ key: 'number', direction: 'asc' }}
        searchPlaceholder="Пошук операції"
        onCellSave={(op, key, value) =>
          update.run({ id: op.id, dto: { ...toSave(op), [key]: value } }).then(() => undefined)
        }
        rowStyle={(op) => (op.active === false ? { opacity: 0.55 } : undefined)}
        rowActions={(op) => (
          <RowActions onEdit={() => setEditing(op)} onDelete={() => remove(op.id, op.name)} />
        )}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Додати операцію
          </Button>
        }
      />
      {editing && (
        <OperationForm operation={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function OperationForm({ operation, onClose }: { operation: Operation | null; onClose: () => void }) {
  const save = useAction(
    (dto: OperationSave) =>
      operation ? operationsApi.update(operation.id, dto) : operationsApi.create(dto),
    { invalidate: [keys.operations, keys.products], success: 'Операцію збережено' },
  );
  const form = useForm<OperationSave>({
    initialValues: operation
      ? toSave(operation)
      : { number: null, name: '', standardSeconds: null, coefficient: 1, active: true },
    validate: { name: (value) => (value.trim() ? null : 'Вкажіть назву') },
  });

  return (
    <Modal opened onClose={onClose} title={operation ? 'Редагування операції' : 'Нова операція'}>
      <form
        onSubmit={form.onSubmit(async (values) => {
          try {
            await save.run(values);
            onClose();
          } catch {
            /* shown */
          }
        })}
      >
        <Stack>
          <SimpleGrid cols={{ base: 1, xs: 3 }}>
            <NumberInput label="Номер" min={0} {...form.getInputProps('number')} />
            <TextInput label="Назва" withAsterisk style={{ gridColumn: 'span 2' }} {...form.getInputProps('name')} />
          </SimpleGrid>
          <SimpleGrid cols={2}>
            <NumberInput label="Норматив, сек" min={0} {...form.getInputProps('standardSeconds')} />
            <NumberInput
              label="Коефіцієнт"
              min={0}
              step={0.1}
              decimalScale={3}
              {...form.getInputProps('coefficient')}
            />
          </SimpleGrid>
          <Switch label="Активна" {...form.getInputProps('active', { type: 'checkbox' })} />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
