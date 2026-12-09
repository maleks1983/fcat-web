import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CopyButton, Button, Stack, Text } from '@mantine/core';
import { IconCopy } from '@tabler/icons-react';
import { boardsApi, keys } from '../api/endpoints';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/common';
import { formatDateTime } from '../lib/format';
const columns = [
    {
        key: 'serialNumber',
        label: 'Серійний номер',
        render: (board) => (_jsx(Text, { ff: "monospace", fw: 600, size: "sm", children: board.serialNumber })),
    },
    {
        key: 'firmwarePath',
        label: 'Прошивка',
        render: (board) => (_jsx(Text, { size: "sm", c: "dimmed", ff: "monospace", children: board.firmwarePath ?? '—' })),
    },
    { key: 'flashedAt', label: 'Прошито', render: (board) => formatDateTime(board.flashedAt) },
];
export default function BoxPage() {
    const { boxId = '' } = useParams();
    const boards = useQuery({ queryKey: keys.boxes('box', boxId), queryFn: () => boardsApi.box(boxId) });
    const serials = (boards.data ?? []).map((board) => board.serialNumber).join('\n');
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: `Коробка ${boxId}`, description: boards.data ? `Плат у коробці: ${boards.data.length}` : undefined, actions: boards.data?.length ? (_jsx(CopyButton, { value: serials, children: ({ copied, copy }) => (_jsx(Button, { variant: "light", color: copied ? 'teal' : undefined, leftSection: _jsx(IconCopy, { size: 16 }), onClick: copy, children: copied ? 'Скопійовано' : 'Копіювати серійні номери' })) })) : undefined }), _jsx(DataTable, { rows: boards.data, loading: boards.isLoading, error: boards.error, columns: columns, rowKey: (board) => board.serialNumber, initialSort: { key: 'flashedAt', direction: 'asc' }, searchPlaceholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440", emptyText: "\u041F\u043B\u0430\u0442 \u0443 \u043A\u043E\u0440\u043E\u0431\u0446\u0456 \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E", pageSize: 50 })] }));
}
