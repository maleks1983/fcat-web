import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, Modal, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { boardTypesApi, keys } from '../../api/endpoints';
import type { BoardType, BoardTypeField, BoardTypeSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';

const toSave = ({ id: _id, ...rest }: BoardType): BoardTypeSave => rest;

export function BoardTypesSection() {
  const query = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
  const [editing, setEditing] = useState<BoardType | 'new' | null>(null);
  const update = useAction(({ id, dto }: { id: number; dto: BoardTypeSave }) => boardTypesApi.update(id, dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
  const remove = useDelete(boardTypesApi.remove, { invalidate: [keys.boardTypes, keys.firmware], what: 'тип плати' });
  const columns: Column<BoardType>[] = [
    { key: 'name', label: 'Назва', editor: { type: 'text' } },
    { key: 'fields', label: 'Полів парсингу', searchable: false, render: (row) => row.fields.length },
    { key: 'description', label: 'Опис', editor: { type: 'textarea' }, render: (row) => row.description || '—' },
  ];
  return <><DataTable rows={query.data} loading={query.isLoading} error={query.error} columns={columns} rowKey={(row) => row.id}
    onCellSave={(row, key, value) => update.run({ id: row.id, dto: { ...toSave(row), [key]: value } }).then(() => undefined)}
    rowActions={(row) => <RowActions onEdit={() => setEditing(row)} onDelete={() => remove(row.id, row.name)} />}
    toolbar={<Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>Додати тип плати</Button>} />
    {editing && <BoardTypeForm boardType={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}</>;
}

function BoardTypeForm({ boardType, onClose }: { boardType: BoardType | null; onClose: () => void }) {
  const save = useAction((dto: BoardTypeSave) => boardType ? boardTypesApi.update(boardType.id, dto) : boardTypesApi.create(dto), { invalidate: [keys.boardTypes, keys.firmware], success: 'Тип плати збережено' });
  const form = useForm({ initialValues: { name: boardType?.name ?? '', description: boardType?.description ?? '', fieldsText: (boardType?.fields ?? []).map((f) => `${f.name}|${f.label ?? ''}|${f.value}`).join('\n') }, validate: { name: (v) => v.trim() ? null : 'Вкажіть назву' } });
  const submit = form.onSubmit(async (v) => { const fields: BoardTypeField[] = v.fieldsText.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => { const [name, label, ...rest] = line.split('|'); return { name: name.trim(), label: label?.trim() || null, value: rest.join('|').trim() }; }); try { await save.run({ name: v.name.trim(), description: v.description.trim() || null, fields }); onClose(); } catch { /* useAction has already shown the error */ } });
  return <Modal opened onClose={onClose} title={boardType ? 'Редагування типу плати' : 'Новий тип плати'} size="lg"><form onSubmit={submit}><Stack><TextInput label="Назва" withAsterisk {...form.getInputProps('name')} /><Textarea label="Опис" {...form.getInputProps('description')} /><Textarea label="Поля парсингу" description="Один рядок: name|підпис|очікуване значення" minRows={6} autosize {...form.getInputProps('fieldsText')} /><Text size="xs" c="dimmed">Поле value — значення, з яким тестовий парсер порівнює отримані дані.</Text><Group justify="flex-end"><Button variant="default" onClick={onClose}>Скасувати</Button><Button type="submit" loading={save.pending}>Зберегти</Button></Group></Stack></form></Modal>;
}
