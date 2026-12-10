import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Checkbox, Group, Modal, NumberInput, Select, Stack, Table, Text, Textarea, TextInput, Tooltip } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconListTree, IconPlus, IconTrash } from '@tabler/icons-react';
import { keys, warehouseApi } from '../../api/endpoints';
import type { StockItem, StockItemSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { useAction, useDelete } from '../../lib/mutations';
import { notifyError } from '../../lib/notify';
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
  const [spec, setSpec] = useState<StockItem | null>(null);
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
    {
      key: 'components',
      label: 'Специфікація',
      value: (row) => row.components.map((component) => component.name).join(', '),
      render: (row) =>
        row.components.length ? (
          <Text size="xs" lineClamp={2}>
            {row.components.map((component) => `${component.name} × ${formatQuantity(component.quantity)}`).join(', ')}
          </Text>
        ) : (
          '—'
        ),
      hideOnMobile: true,
    },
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
          >
            <Tooltip label="Специфікація: з чого складається">
              <ActionIcon variant="subtle" onClick={() => setSpec(row)} aria-label="Специфікація">
                <IconListTree size={18} />
              </ActionIcon>
            </Tooltip>
          </RowActions>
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
      {spec && <SpecForm item={spec} items={items.data ?? []} onClose={() => setSpec(null)} />}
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

type SpecRow = { key: number; componentId: string | null; quantity: number | string };
let nextSpecKey = 1;

/** What one unit of an item is made of; production output takes these from stock. */
function SpecForm({ item, items, onClose }: { item: StockItem; items: StockItem[]; onClose: () => void }) {
  const [rows, setRows] = useState<SpecRow[]>(() =>
    item.components.length
      ? item.components.map((component) => ({ key: nextSpecKey++, componentId: String(component.componentId), quantity: component.quantity }))
      : [{ key: nextSpecKey++, componentId: null, quantity: '' }],
  );
  const save = useAction(
    (list: { componentId: number; quantity: number }[]) => warehouseApi.saveComponents(item.id, list),
    { invalidate: [keys.warehouseAll], success: 'Специфікацію збережено' },
  );
  const options = items
    .filter((other) => other.id !== item.id && (!other.archived || rows.some((row) => row.componentId === String(other.id))))
    .map((other) => ({ value: String(other.id), label: `${other.name}${other.article ? ` · ${other.article}` : ''}` }));
  const unitOf = (id: string | null) => items.find((other) => String(other.id) === id)?.unit ?? '';
  const setRow = (key: number, patch: Partial<SpecRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const submit = async () => {
    const filled = rows.filter((row) => row.componentId || row.quantity !== '');
    if (filled.some((row) => !row.componentId || !(Number(row.quantity) > 0))) {
      notifyError('У кожному рядку виберіть комплектуючу й кількість більшу за нуль', 'Перевірте специфікацію');
      return;
    }
    try {
      await save.run(filled.map((row) => ({ componentId: Number(row.componentId), quantity: Number(row.quantity) })));
      onClose();
    } catch {
      /* already shown */
    }
  };

  return (
    <Modal opened onClose={onClose} title={`Специфікація: ${item.name}`} size="lg">
      <Stack>
        <Text size="sm" c="dimmed">
          Скільки кожної позиції йде на 1 {item.unit} виробу. Під час випуску продукції це списується зі складу.
        </Text>
        <Table withTableBorder verticalSpacing={4}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Комплектуюча</Table.Th>
              <Table.Th w={170}>На 1 {item.unit}</Table.Th>
              <Table.Th w={40} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={row.key}>
                <Table.Td>
                  <Select
                    data={options}
                    value={row.componentId}
                    onChange={(value) => setRow(row.key, { componentId: value })}
                    searchable
                    placeholder="Виберіть позицію"
                    nothingFoundMessage="Не знайдено"
                  />
                </Table.Td>
                <Table.Td>
                  <NumberInput
                    value={row.quantity}
                    onChange={(value) => setRow(row.key, { quantity: value })}
                    min={0}
                    decimalScale={3}
                    rightSection={<Text size="xs" c="dimmed">{unitOf(row.componentId)}</Text>}
                  />
                </Table.Td>
                <Table.Td>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    onClick={() => setRows((current) => current.filter((other) => other.key !== row.key))}
                    aria-label="Прибрати рядок"
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        <Group justify="space-between">
          <Button
            variant="light"
            leftSection={<IconPlus size={16} />}
            onClick={() => setRows((current) => [...current, { key: nextSpecKey++, componentId: null, quantity: '' }])}
          >
            Додати рядок
          </Button>
          <Group gap="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button onClick={submit} loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}
