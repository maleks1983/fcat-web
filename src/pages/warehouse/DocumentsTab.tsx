import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, Menu, SegmentedControl, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconChevronDown, IconPlus } from '@tabler/icons-react';
import { keys, warehouseApi } from '../../api/endpoints';
import type { StockDocument, StockDocumentType } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { formatDate, toIsoDate } from '../../lib/format';
import { COUNTERPARTY_LABELS, DOCUMENT_TYPE_COLORS, DOCUMENT_TYPE_LABELS } from '../../lib/warehouse';
import { DocumentModal } from './DocumentModal';
import type { DocumentTarget } from './DocumentModal';

type TypeFilter = 'ALL' | StockDocumentType;
const TYPES: StockDocumentType[] = ['RECEIPT', 'PRODUCTION', 'SHIPMENT', 'INVENTORY'];

/** Receipts, shipments and stock counts; a row opens the document. */
export function DocumentsTab() {
  const [type, setType] = useState<TypeFilter>('ALL');
  const [range, setRange] = useState<[string | null, string | null]>([null, null]);
  const [opened, setOpened] = useState<DocumentTarget | null>(null);
  const [from, to] = range;
  const documents = useQuery({
    queryKey: keys.warehouse('documents', type, from, to),
    queryFn: () => warehouseApi.documents(type === 'ALL' ? null : type, from, to),
  });

  const columns: Column<StockDocument>[] = [
    { key: 'docDate', label: 'Дата', sortable: true, render: (row) => formatDate(row.docDate) },
    {
      key: 'number',
      label: 'Документ',
      render: (row) => (
        <Group gap={6} wrap="nowrap">
          <Badge size="sm" variant="light" color={DOCUMENT_TYPE_COLORS[row.type]}>
            {DOCUMENT_TYPE_LABELS[row.type]}
          </Badge>
          <Text size="sm" ff="monospace">
            {row.number}
          </Text>
        </Group>
      ),
      value: (row) => `${DOCUMENT_TYPE_LABELS[row.type]} ${row.number}`,
    },
    {
      key: 'status',
      label: 'Стан',
      value: (row) => (row.status === 'POSTED' ? 'Проведено' : 'Чернетка'),
      render: (row) =>
        row.status === 'POSTED' ? (
          <Badge color="teal" variant="light" size="sm">
            Проведено
          </Badge>
        ) : (
          <Badge color="gray" variant="outline" size="sm">
            Чернетка
          </Badge>
        ),
    },
    {
      key: 'counterparty',
      label: 'Контрагент',
      value: (row) => row.counterparty ?? (row.productionTaskId ? `Завдання №${row.productionTaskId}` : ''),
      render: (row) =>
        row.productionTaskId ? (
          <Text size="sm">Із завдання №{row.productionTaskId}</Text>
        ) : row.counterparty ? (
          <Text size="sm">
            <Text span size="xs" c="dimmed">
              {COUNTERPARTY_LABELS[row.type]}:{' '}
            </Text>
            {row.counterparty}
          </Text>
        ) : (
          '—'
        ),
    },
    { key: 'lineCount', label: 'Рядків', align: 'right', hideOnMobile: true },
    { key: 'createdBy', label: 'Створив', render: (row) => row.createdBy || 'автоматично', hideOnMobile: true },
    { key: 'comment', label: 'Коментар', render: (row) => row.comment || '—', hideOnMobile: true, hidden: true },
  ];

  return (
    <>
      <DataTable
        rows={documents.data}
        loading={documents.isLoading}
        error={documents.error}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setOpened({ id: row.id })}
        cardTitle={(row) => `${DOCUMENT_TYPE_LABELS[row.type]} ${row.number}`}
        tableId="warehouse-documents"
        emptyText="Документів немає"
        toolbar={
          <Group gap="sm" wrap="wrap">
            <Menu position="bottom-start">
              <Menu.Target>
                <Button leftSection={<IconPlus size={16} />} rightSection={<IconChevronDown size={14} />}>
                  Новий документ
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {TYPES.map((value) => (
                  <Menu.Item key={value} onClick={() => setOpened({ type: value })}>
                    {DOCUMENT_TYPE_LABELS[value]}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
            <SegmentedControl
              value={type}
              onChange={(value) => setType(value as TypeFilter)}
              data={[{ value: 'ALL', label: 'Усі' }, ...TYPES.map((value) => ({ value, label: DOCUMENT_TYPE_LABELS[value] }))]}
            />
            <DatePickerInput
              type="range"
              aria-label="Період"
              placeholder="За весь час"
              clearable
              value={range}
              onChange={(value) => setRange([toIsoDate(value[0]), toIsoDate(value[1])])}
              valueFormat="DD.MM.YYYY"
              w={240}
            />
          </Group>
        }
      />
      {opened && <DocumentModal target={opened} onClose={() => setOpened(null)} />}
    </>
  );
}
