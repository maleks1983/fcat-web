import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconCheck, IconListDetails, IconPlus, IconRotate2, IconTrash } from '@tabler/icons-react';
import { keys, warehouseApi } from '../../api/endpoints';
import type { StockDocument, StockDocumentSave, StockDocumentType } from '../../api/types';
import { formatDate, formatDateTime, today, toIsoDate } from '../../lib/format';
import { useAction } from '../../lib/mutations';
import { confirmAction, notifyError } from '../../lib/notify';
import {
  COUNTERPARTY_LABELS,
  DOCUMENT_TYPE_COLORS,
  DOCUMENT_TYPE_LABELS,
  formatQuantity,
  ITEM_KIND_LABELS,
} from '../../lib/warehouse';

/** A document to open: an existing one by id, or a new one of a type. */
export type DocumentTarget = { id: number } | { type: StockDocumentType };

export function DocumentModal({ target, onClose }: { target: DocumentTarget; onClose: () => void }) {
  const [id, setId] = useState<number | null>('id' in target ? target.id : null);
  const document = useQuery({
    queryKey: keys.warehouse('document', id),
    queryFn: () => warehouseApi.document(id!),
    enabled: id !== null,
  });
  const type = document.data?.type ?? ('type' in target ? target.type : 'RECEIPT');
  const title = document.data
    ? `${DOCUMENT_TYPE_LABELS[type]} ${document.data.number}`
    : `${DOCUMENT_TYPE_LABELS[type]}: новий документ`;

  return (
    <Modal opened onClose={onClose} title={title} size="xl">
      {id !== null && !document.data ? (
        <Skeleton height={200} />
      ) : document.data?.status === 'POSTED' ? (
        <PostedDocument document={document.data} onClose={onClose} />
      ) : (
        <DraftEditor
          key={document.data?.id ?? 'new'}
          type={type}
          document={document.data ?? null}
          onSaved={(saved) => setId(saved.id)}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

type LineInput = { key: number; itemId: string | null; quantity: number | string };

let nextKey = 1;
const newLine = (itemId: string | null = null, quantity: number | string = ''): LineInput => ({
  key: nextKey++,
  itemId,
  quantity,
});

function DraftEditor({
  type,
  document,
  onSaved,
  onClose,
}: {
  type: StockDocumentType;
  document: StockDocument | null;
  onSaved: (document: StockDocument) => void;
  onClose: () => void;
}) {
  const items = useQuery({ queryKey: keys.warehouse('items'), queryFn: warehouseApi.items });
  const balances = useQuery({ queryKey: keys.warehouse('balances', null), queryFn: () => warehouseApi.balances(null) });
  const [docDate, setDocDate] = useState<string>(document?.docDate ?? today());
  const [counterparty, setCounterparty] = useState(document?.counterparty ?? '');
  const [comment, setComment] = useState(document?.comment ?? '');
  const [lines, setLines] = useState<LineInput[]>(() =>
    document?.lines?.length
      ? document.lines.map((line) => newLine(String(line.itemId), line.quantity))
      : [newLine()],
  );
  const [busy, setBusy] = useState(false);
  const invalidate = { invalidate: [keys.warehouseAll] };
  const save = useAction(
    (dto: StockDocumentSave) => (document ? warehouseApi.update(document.id, dto) : warehouseApi.create(dto)),
    invalidate,
  );
  const post = useAction((id: number) => warehouseApi.post(id), { ...invalidate, success: 'Документ проведено' });
  const remove = useAction((id: number) => warehouseApi.remove(id), { ...invalidate, success: 'Чернетку видалено' });

  const isCount = type === 'INVENTORY';
  const counterpartyLabel = COUNTERPARTY_LABELS[type];
  const balanceOf = useMemo(() => new Map((balances.data ?? []).map((row) => [row.itemId, row.quantity])), [balances.data]);
  const used = new Set(lines.map((line) => line.itemId));
  const itemOptions = useMemo(
    () =>
      (items.data ?? [])
        .filter((item) => !item.archived || used.has(String(item.id)))
        .map((item) => ({
          value: String(item.id),
          label: `${item.name}${item.article ? ` · ${item.article}` : ''}`,
          group: item.kind === 'PRODUCT' ? 'Вироби' : 'Комплектуючі',
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items.data, lines],
  );
  const grouped = ['Вироби', 'Комплектуючі'].map((group) => ({
    group,
    items: itemOptions.filter((option) => option.group === group).map(({ value, label }) => ({ value, label })),
  }));
  const unitOf = (itemId: string | null) => items.data?.find((item) => String(item.id) === itemId)?.unit ?? '';

  const setLine = (key: number, patch: Partial<LineInput>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  /** Stock count: one line per item that is in stock or not archived, with the book quantity. */
  const fillAll = () => {
    const present = new Set(lines.filter((line) => line.itemId).map((line) => line.itemId));
    const added = (items.data ?? [])
      .filter((item) => !item.archived && !present.has(String(item.id)))
      .map((item) => newLine(String(item.id), balanceOf.get(item.id) ?? 0));
    setLines((current) => [...current.filter((line) => line.itemId), ...added]);
  };

  const dto = (): StockDocumentSave | null => {
    const filled = lines.filter((line) => line.itemId || line.quantity !== '');
    if (filled.some((line) => !line.itemId)) {
      notifyError('У рядку не вибрано позицію', 'Перевірте документ');
      return null;
    }
    if (filled.some((line) => line.quantity === '' || Number(line.quantity) < 0 || (!isCount && Number(line.quantity) === 0))) {
      notifyError(isCount ? 'Вкажіть фактичну кількість у кожному рядку' : 'Кількість має бути більшою за нуль', 'Перевірте документ');
      return null;
    }
    return {
      type,
      docDate,
      counterparty: counterparty.trim() || null,
      comment: comment.trim() || null,
      lines: filled.map((line) => ({ itemId: Number(line.itemId), quantity: Number(line.quantity) })),
    };
  };

  const run = async (andPost: boolean) => {
    const body = dto();
    if (!body) return;
    if (andPost && body.lines.length === 0) {
      notifyError('Додайте хоча б один рядок', 'Перевірте документ');
      return;
    }
    setBusy(true);
    try {
      const saved = await save.run(body);
      onSaved(saved);
      if (andPost) await post.run(saved.id);
      onClose();
    } catch {
      /* already shown; a saved draft stays open */
    } finally {
      setBusy(false);
    }
  };

  const deleteDraft = async () => {
    if (!document) return onClose();
    const confirmed = await confirmAction({
      title: 'Видалити чернетку?',
      message: `Документ ${document.number} буде видалено.`,
      confirmLabel: 'Видалити',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await remove.run(document.id);
      onClose();
    } catch {
      /* already shown */
    }
  };

  return (
    <Stack>
      <Group gap="xs">
        <Badge color={DOCUMENT_TYPE_COLORS[type]} variant="light">
          {DOCUMENT_TYPE_LABELS[type]}
        </Badge>
        <Badge color="gray" variant="outline">
          Чернетка
        </Badge>
        {document && (
          <Text size="xs" c="dimmed">
            створив {document.createdBy ?? '—'}, {formatDateTime(document.createdAt)}
          </Text>
        )}
      </Group>
      <Group grow align="flex-start">
        <DateInput
          label="Дата"
          value={docDate}
          onChange={(value) => setDocDate(toIsoDate(value) ?? today())}
          valueFormat="DD.MM.YYYY"
        />
        {counterpartyLabel && (
          <TextInput label={counterpartyLabel} value={counterparty} onChange={(event) => setCounterparty(event.currentTarget.value)} />
        )}
      </Group>

      <Table withTableBorder verticalSpacing={4}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Позиція</Table.Th>
            {isCount && <Table.Th ta="right">За обліком</Table.Th>}
            <Table.Th w={160}>{isCount ? 'Фактично' : 'Кількість'}</Table.Th>
            {isCount ? <Table.Th ta="right">Різниця</Table.Th> : <Table.Th ta="right">Є на складі</Table.Th>}
            <Table.Th w={40} />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {lines.map((line) => {
            const have = line.itemId ? balanceOf.get(Number(line.itemId)) ?? 0 : null;
            const unit = unitOf(line.itemId);
            const difference = isCount && have !== null && line.quantity !== '' ? Number(line.quantity) - have : null;
            const short = type === 'SHIPMENT' && have !== null && line.quantity !== '' && Number(line.quantity) > have;
            return (
              <Table.Tr key={line.key}>
                <Table.Td>
                  <Select
                    data={grouped}
                    value={line.itemId}
                    onChange={(value) => setLine(line.key, { itemId: value })}
                    searchable
                    placeholder="Виберіть позицію"
                    nothingFoundMessage="Не знайдено"
                    comboboxProps={{ withinPortal: true }}
                  />
                </Table.Td>
                {isCount && <Table.Td ta="right">{formatQuantity(have, unit)}</Table.Td>}
                <Table.Td>
                  <NumberInput
                    value={line.quantity}
                    onChange={(value) => setLine(line.key, { quantity: value })}
                    min={0}
                    decimalScale={3}
                    rightSection={<Text size="xs" c="dimmed">{unit}</Text>}
                    error={short}
                  />
                </Table.Td>
                {isCount ? (
                  <Table.Td ta="right" c={difference ? (difference < 0 ? 'red' : 'teal') : undefined}>
                    {difference === null ? '—' : `${difference > 0 ? '+' : ''}${formatQuantity(difference)}`}
                  </Table.Td>
                ) : (
                  <Table.Td ta="right" c={short ? 'red' : 'dimmed'}>
                    {formatQuantity(have, unit)}
                  </Table.Td>
                )}
                <Table.Td>
                  <Tooltip label="Прибрати рядок">
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() => setLines((current) => current.filter((other) => other.key !== line.key))}
                      aria-label="Прибрати рядок"
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Tooltip>
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
      <Group gap="sm">
        <Button variant="light" leftSection={<IconPlus size={16} />} onClick={() => setLines((current) => [...current, newLine()])}>
          Додати рядок
        </Button>
        {isCount && (
          <Button variant="subtle" leftSection={<IconListDetails size={16} />} onClick={fillAll}>
            Заповнити всіма позиціями
          </Button>
        )}
      </Group>
      {isCount && (
        <Text size="xs" c="dimmed">
          Вкажіть, скільки фактично є. При проведенні залишок кожної позиції стане таким, як у документі; різниця запишеться
          як рух. Позиції, яких немає в документі, не змінюються.
        </Text>
      )}
      <Textarea label="Коментар" autosize minRows={2} value={comment} onChange={(event) => setComment(event.currentTarget.value)} />
      <Group justify="space-between">
        <Button variant="subtle" color="red" onClick={deleteDraft} disabled={busy}>
          {document ? 'Видалити чернетку' : 'Скасувати'}
        </Button>
        <Group gap="sm">
          <Button variant="default" onClick={() => run(false)} loading={busy && !post.pending}>
            Зберегти чернетку
          </Button>
          <Button leftSection={<IconCheck size={16} />} onClick={() => run(true)} loading={busy}>
            Провести
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}

function PostedDocument({ document, onClose }: { document: StockDocument; onClose: () => void }) {
  const unpost = useAction((id: number) => warehouseApi.unpost(id), {
    invalidate: [keys.warehouseAll],
    success: 'Проведення скасовано: документ знову чернетка',
  });
  const isCount = document.type === 'INVENTORY';
  const counterpartyLabel = COUNTERPARTY_LABELS[document.type];

  const undo = async () => {
    const confirmed = await confirmAction({
      title: 'Скасувати проведення?',
      message: `Рух документа ${document.number} зникне із залишків, документ стане чернеткою, і його можна буде змінити.`,
      confirmLabel: 'Скасувати проведення',
    });
    if (!confirmed) return;
    try {
      await unpost.run(document.id);
    } catch {
      /* already shown */
    }
  };

  return (
    <Stack>
      <Group gap="xs">
        <Badge color={DOCUMENT_TYPE_COLORS[document.type]} variant="light">
          {DOCUMENT_TYPE_LABELS[document.type]}
        </Badge>
        <Badge color="teal" variant="filled">
          Проведено
        </Badge>
        <Text size="xs" c="dimmed">
          {document.postedBy ?? '—'}, {formatDateTime(document.postedAt)}
        </Text>
      </Group>
      <Group gap="xl">
        <Text size="sm">
          Дата: <b>{formatDate(document.docDate)}</b>
        </Text>
        {counterpartyLabel && (
          <Text size="sm">
            {counterpartyLabel}: <b>{document.counterparty || '—'}</b>
          </Text>
        )}
      </Group>
      <Table withTableBorder striped>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Позиція</Table.Th>
            <Table.Th>Вид</Table.Th>
            {isCount && <Table.Th ta="right">За обліком</Table.Th>}
            <Table.Th ta="right">{isCount ? 'Фактично' : 'Кількість'}</Table.Th>
            {isCount && <Table.Th ta="right">Різниця</Table.Th>}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {(document.lines ?? []).map((line) => (
            <Table.Tr key={line.itemId}>
              <Table.Td>{line.itemName}</Table.Td>
              <Table.Td>
                <Text size="xs" c="dimmed">
                  {ITEM_KIND_LABELS[line.itemKind]}
                </Text>
              </Table.Td>
              {isCount && <Table.Td ta="right">{formatQuantity(line.bookQuantity, line.unit)}</Table.Td>}
              <Table.Td ta="right" fw={600}>
                {formatQuantity(line.quantity, line.unit)}
              </Table.Td>
              {isCount && (
                <Table.Td ta="right" c={line.difference ? (line.difference < 0 ? 'red' : 'teal') : undefined}>
                  {line.difference === null ? '—' : `${line.difference > 0 ? '+' : ''}${formatQuantity(line.difference)}`}
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      {document.comment && (
        <Alert variant="light" color="gray" title="Коментар">
          {document.comment}
        </Alert>
      )}
      <Group justify="space-between">
        <Button variant="subtle" leftSection={<IconRotate2 size={16} />} onClick={undo} loading={unpost.pending}>
          Скасувати проведення
        </Button>
        <Button variant="default" onClick={onClose}>
          Закрити
        </Button>
      </Group>
    </Stack>
  );
}
