import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Checkbox, Group, Modal, NumberInput, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { keys, warehouseApi } from '../../api/endpoints';
import type { StockItem, StockItemSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';
import { formatQuantity, ITEM_KIND_LABELS } from '../../lib/warehouse';

const UNITS = ['шт', 'м', 'кг', 'г', 'л', 'уп', 'компл'];

/**
 * What the warehouse counts: every product of the catalog (added automatically, named there) and
 * the components added here.
 */
export function ItemsTab() {
  const items = useQuery({ queryKey: keys.warehouse('items'), queryFn: warehouseApi.items });
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<StockItem | 'new' | null>(null);
  const remove = useDelete(warehouseApi.removeItem, { invalidate: [keys.warehouseAll], what: 'комплектуючу' });
  const rows = useMemo(() => (items.data ?? []).filter((row) => archived || !row.archived), [items.data, archived]);

  const columns: Column<StockItem>[] = [
    {
      key: 'name',
      label: 'Назва',
      sortable: true,
      render: (row) => (
        <Group gap={6} wrap="nowrap">
          <Text size="sm" fw={500}>
            {row.name}
          </Text>
          {row.archived && (
            <Badge size="xs" color="gray" variant="light">
              архів
            </Badge>
          )}
        </Group>
      ),
    },
    {
      key: 'kind',
      label: 'Вид',
      sortable: true,
      value: (row) => ITEM_KIND_LABELS[row.kind],
      render: (row) => (
        <Badge variant="light" color={row.kind === 'PRODUCT' ? 'indigo' : 'gray'}>
          {ITEM_KIND_LABELS[row.kind]}
        </Badge>
      ),
    },
    { key: 'article', label: 'Артикул', render: (row) => row.article || '—' },
    { key: 'unit', label: 'Одиниця' },
    { key: 'minQuantity', label: 'Мінімальний залишок', align: 'right', render: (row) => (row.minQuantity ? formatQuantity(row.minQuantity, row.unit) : '—'), hideOnMobile: true },
    { key: 'comment', label: 'Примітка', render: (row) => row.comment || '—', hideOnMobile: true },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        loading={items.isLoading}
        error={items.error}
        columns={columns}
        rowKey={(row) => row.id}
        initialSort={{ key: 'kind', direction: 'desc' }}
        pageSize={50}
        tableId="warehouse-items"
        emptyText="Позицій немає"
        rowActions={(row) => (
          <RowActions
            onEdit={() => setEditing(row)}
            onDelete={row.kind === 'COMPONENT' ? () => remove(row.id, row.name) : undefined}
          />
        )}
        toolbar={
          <Group gap="sm">
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Додати комплектуючу
            </Button>
            <Checkbox label="Архівні" checked={archived} onChange={(event) => setArchived(event.currentTarget.checked)} />
          </Group>
        }
      />
      <Text size="xs" c="dimmed" mt="xs">
        Вироби беруться з каталогу продуктів автоматично; тут для них задаються артикул, одиниця і мінімальний залишок.
      </Text>
      {editing && <ItemForm item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ItemForm({ item, onClose }: { item: StockItem | null; onClose: () => void }) {
  const isProduct = item?.kind === 'PRODUCT';
  const save = useAction(
    (dto: StockItemSave) => (item ? warehouseApi.updateItem(item.id, dto) : warehouseApi.createItem(dto)),
    { invalidate: [keys.warehouseAll], success: 'Позицію збережено' },
  );
  const form = useForm({
    initialValues: {
      name: item?.name ?? '',
      article: item?.article ?? '',
      unit: item?.unit ?? 'шт',
      minQuantity: (item?.minQuantity ?? '') as number | string,
      comment: item?.comment ?? '',
      archived: item?.archived ?? false,
    },
    validate: {
      name: (value) => (isProduct || value.trim() ? null : 'Вкажіть назву'),
      unit: (value) => (value.trim() ? null : 'Вкажіть одиницю'),
    },
  });
  const submit = form.onSubmit(async (values) => {
    try {
      await save.run({
        name: isProduct ? undefined : values.name.trim(),
        article: values.article.trim(),
        unit: values.unit.trim(),
        minQuantity: values.minQuantity === '' ? 0 : Number(values.minQuantity),
        comment: values.comment.trim(),
        archived: values.archived,
      });
      onClose();
    } catch {
      /* useAction has already shown the error */
    }
  });

  return (
    <Modal opened onClose={onClose} title={item ? (isProduct ? 'Виріб на складі' : 'Комплектуюча') : 'Нова комплектуюча'}>
      <form onSubmit={submit}>
        <Stack>
          <TextInput
            label="Назва"
            withAsterisk={!isProduct}
            disabled={isProduct}
            description={isProduct ? 'Назва виробу береться з каталогу продуктів' : undefined}
            {...form.getInputProps('name')}
          />
          <Group grow>
            <TextInput label="Артикул" {...form.getInputProps('article')} />
            <TextInput label="Одиниця" withAsterisk list="stock-units" {...form.getInputProps('unit')} />
          </Group>
          <datalist id="stock-units">
            {UNITS.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
          <NumberInput
            label="Мінімальний залишок"
            description="Нижче за нього позиція позначається як «мало». Порожньо: без обмеження."
            min={0}
            decimalScale={3}
            {...form.getInputProps('minQuantity')}
          />
          <Textarea label="Примітка" autosize minRows={2} {...form.getInputProps('comment')} />
          {item && <Checkbox label="В архіві (не пропонується в нових документах)" {...form.getInputProps('archived', { type: 'checkbox' })} />}
          <Group justify="flex-end">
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
