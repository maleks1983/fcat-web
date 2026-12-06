import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CopyButton, Button, Stack, Text } from '@mantine/core';
import { IconCopy } from '@tabler/icons-react';
import { boardsApi, keys } from '../api/endpoints';
import type { BoxBoard } from '../api/types';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { PageHeader } from '../components/common';
import { formatDateTime } from '../lib/format';

const columns: Column<BoxBoard>[] = [
  {
    key: 'serialNumber',
    label: 'Серійний номер',
    render: (board) => (
      <Text ff="monospace" fw={600} size="sm">
        {board.serialNumber}
      </Text>
    ),
  },
  {
    key: 'firmwarePath',
    label: 'Прошивка',
    render: (board) => (
      <Text size="sm" c="dimmed" ff="monospace">
        {board.firmwarePath ?? '—'}
      </Text>
    ),
  },
  { key: 'flashedAt', label: 'Прошито', render: (board) => formatDateTime(board.flashedAt) },
];

export default function BoxPage() {
  const { boxId = '' } = useParams();
  const boards = useQuery({ queryKey: keys.boxes('box', boxId), queryFn: () => boardsApi.box(boxId) });
  const serials = (boards.data ?? []).map((board) => board.serialNumber).join('\n');

  return (
    <Stack gap="lg">
      <PageHeader
        title={`Коробка ${boxId}`}
        description={boards.data ? `Плат у коробці: ${boards.data.length}` : undefined}
        actions={
          boards.data?.length ? (
            <CopyButton value={serials}>
              {({ copied, copy }) => (
                <Button variant="light" color={copied ? 'teal' : undefined} leftSection={<IconCopy size={16} />} onClick={copy}>
                  {copied ? 'Скопійовано' : 'Копіювати серійні номери'}
                </Button>
              )}
            </CopyButton>
          ) : undefined
        }
      />
      <DataTable
        rows={boards.data}
        loading={boards.isLoading}
        error={boards.error}
        columns={columns}
        rowKey={(board) => board.serialNumber}
        initialSort={{ key: 'flashedAt', direction: 'asc' }}
        searchPlaceholder="Серійний номер"
        emptyText="Плат у коробці не знайдено"
        pageSize={50}
      />
    </Stack>
  );
}
