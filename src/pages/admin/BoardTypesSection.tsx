import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Divider, Group, Modal, NumberInput, Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { boardTypesApi, keys, operationsApi } from '../../api/endpoints';
import type { BoardType, BoardTypeSave, FirmwareProfile } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';
import { boardFirmwareProfile, FIRMWARE_PROFILE_LABELS } from '../../lib/firmwareProfiles';

const PROFILE_OPTIONS = Object.entries(FIRMWARE_PROFILE_LABELS).map(([value, label]) => ({ value, label }));

const toSave = ({ id: _id, ...rest }: BoardType): BoardTypeSave => rest;

export function BoardTypesSection() {
  const query = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
  const [editing, setEditing] = useState<BoardType | 'new' | null>(null);
  const update = useAction(({ id, dto }: { id: number; dto: BoardTypeSave }) => boardTypesApi.update(id, dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
  const remove = useDelete(boardTypesApi.remove, { invalidate: [keys.boardTypes, keys.firmware], what: 'тип плати' });
  const columns: Column<BoardType>[] = [
    { key: 'name', label: 'Назва', editor: { type: 'text' } },
    { key: 'firmwareProfile', label: 'Профіль', render: (row) => FIRMWARE_PROFILE_LABELS[boardFirmwareProfile(row)] },
    { key: 'norms', label: 'Норми', searchable: false, render: (row) => row.norms.length ? row.norms.map((n) => `${n.operationName ?? n.operationId} ×${n.factor ?? 1}`).join(', ') : '—' },
    { key: 'description', label: 'Опис', editor: { type: 'textarea' }, render: (row) => row.description || '—' },
  ];
  return <><DataTable rows={query.data} loading={query.isLoading} error={query.error} columns={columns} rowKey={(row) => row.id}
    onCellSave={(row, key, value) => update.run({ id: row.id, dto: { ...toSave(row), [key]: value } }).then(() => undefined)}
    rowActions={(row) => <RowActions onEdit={() => setEditing(row)} onDelete={() => remove(row.id, row.name)} />}
    toolbar={<Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>Додати тип плати</Button>} />
    {editing && <BoardTypeForm boardType={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}</>;
}

type NormInput = { coefficient: number | string; standardSeconds: number | string };

const numberOrNull = (value: number | string) => (value === '' || value === null || value === undefined ? null : Number(value));

function BoardTypeForm({ boardType, onClose }: { boardType: BoardType | null; onClose: () => void }) {
  const save = useAction((dto: BoardTypeSave) => boardType ? boardTypesApi.update(boardType.id, dto) : boardTypesApi.create(dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
  const operations = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
  const existingNorms = Object.fromEntries((boardType?.norms ?? []).map((n) => [String(n.operationId), { coefficient: n.coefficient ?? '', standardSeconds: n.standardSeconds ?? '' }])) as Record<string, NormInput>;
  const form = useForm({
    initialValues: {
      name: boardType?.name ?? '',
      description: boardType?.description ?? '',
      firmwareProfile: boardFirmwareProfile(boardType),
      norms: existingNorms,
    },
    validate: { name: (v) => v.trim() ? null : 'Вкажіть назву' },
  });
  const shownOperations = (operations.data ?? []).filter((op) => op.active !== false || form.values.norms[String(op.id)]);
  const norm = (id: number): NormInput => form.values.norms[String(id)] ?? { coefficient: '', standardSeconds: '' };
  const setNorm = (id: number, patch: Partial<NormInput>) => form.setFieldValue('norms', { ...form.values.norms, [String(id)]: { ...norm(id), ...patch } });
  const submit = form.onSubmit(async (v) => {
    const norms = Object.entries(v.norms)
      .map(([operationId, n]) => ({ operationId: Number(operationId), coefficient: numberOrNull(n.coefficient), standardSeconds: numberOrNull(n.standardSeconds) }))
      .filter((n) => n.coefficient !== null || n.standardSeconds !== null);
    try { await save.run({ name: v.name.trim(), description: v.description.trim() || null, firmwareProfile: v.firmwareProfile as FirmwareProfile, norms }); onClose(); } catch { /* useAction has already shown the error */ }
  });
  return <Modal opened onClose={onClose} title={boardType ? 'Редагування типу плати' : 'Новий тип плати'} size="lg"><form onSubmit={submit}><Stack>
    <TextInput label="Назва" withAsterisk {...form.getInputProps('name')} />
    <Select label="Профіль прошивки і тестування" description="Визначає поля прошивки, правила назви, доступні MCU та парсер діагностичного звіту." data={PROFILE_OPTIONS} allowDeselect={false} {...form.getInputProps('firmwareProfile')} />
    <Textarea label="Опис" {...form.getInputProps('description')} />
    <Divider label="Норми операцій" labelPosition="left" />
    <Text size="xs" c="dimmed">Операції спільні для всіх типів. Тут вказується, у скільки разів довше операція триває на цьому типі (коефіцієнт), або явний час. Порожньо — як у самої операції (коефіцієнт 1).</Text>
    {shownOperations.map((op) => <Group key={op.id} gap="xs" wrap="nowrap" align="flex-end">
      <Text size="sm" style={{ flex: 1 }}>{`${op.number ?? ''} ${op.name}`.trim()}<Text span size="xs" c="dimmed">{op.standardSeconds ? ` · ${op.standardSeconds} с` : ''}</Text></Text>
      <NumberInput w={110} size="xs" label="Коефіцієнт" placeholder="1" min={0.01} step={0.1} decimalScale={2} value={norm(op.id).coefficient} onChange={(value) => setNorm(op.id, { coefficient: value })} />
      <NumberInput w={110} size="xs" label="Або час, с" placeholder={op.standardSeconds ? String(op.standardSeconds) : ''} min={0} allowDecimal={false} disabled={norm(op.id).coefficient !== ''} value={norm(op.id).standardSeconds} onChange={(value) => setNorm(op.id, { standardSeconds: value })} />
    </Group>)}
    <Group justify="flex-end"><Button variant="default" onClick={onClose}>Скасувати</Button><Button type="submit" loading={save.pending}>Зберегти</Button></Group>
  </Stack></form></Modal>;
}
