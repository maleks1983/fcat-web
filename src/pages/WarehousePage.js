import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Grid, Group, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconBox, IconCpu, IconSearch } from '@tabler/icons-react';
import { keys, ordersApi } from '../api/endpoints';
import { PageHeader } from '../components/common';
import { Shipments } from '../components/Shipments';
import { OrderStatusBadge } from '../components/common';
export default function WarehousePage() {
    const navigate = useNavigate();
    const [box, setBox] = useState('');
    const [serial, setSerial] = useState('');
    const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });
    const inWork = (reworks.data ?? []).filter((item) => item.status !== 'AWAITING_SHIPMENT');
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: "\u0421\u043A\u043B\u0430\u0434", description: "\u041F\u043E\u0441\u0438\u043B\u043A\u0438 \u043A\u043B\u0456\u0454\u043D\u0442\u0456\u0432, \u043A\u043E\u0440\u043E\u0431\u043A\u0438 \u0437 \u043F\u043B\u0430\u0442\u0430\u043C\u0438 \u0442\u0430 \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0430" }), _jsxs(SimpleGrid, { cols: { base: 1, md: 2 }, spacing: "lg", children: [_jsx(Card, { withBorder: true, padding: "md", children: _jsx("form", { onSubmit: (event) => {
                                event.preventDefault();
                                if (box.trim())
                                    navigate(`/box/${encodeURIComponent(box.trim())}`);
                            }, children: _jsxs(Group, { gap: "sm", align: "flex-end", wrap: "wrap", children: [_jsx(TextInput, { label: "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043A\u043E\u0440\u043E\u0431\u043A\u0443", placeholder: "\u041D\u043E\u043C\u0435\u0440 \u043A\u043E\u0440\u043E\u0431\u043A\u0438", leftSection: _jsx(IconBox, { size: 16 }), inputMode: "numeric", value: box, onChange: (event) => setBox(event.currentTarget.value), style: { flex: 1, minWidth: 200 }, size: "md" }), _jsx(Button, { type: "submit", size: "md", leftSection: _jsx(IconSearch, { size: 16 }), children: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u043F\u043B\u0430\u0442\u0438" })] }) }) }), _jsx(Card, { withBorder: true, padding: "md", children: _jsx("form", { onSubmit: (event) => {
                                event.preventDefault();
                                const value = serial.trim();
                                navigate(value ? `/board-history?serial=${encodeURIComponent(value)}` : '/board-history');
                            }, children: _jsxs(Group, { gap: "sm", align: "flex-end", wrap: "wrap", children: [_jsx(TextInput, { label: "\u0406\u0441\u0442\u043E\u0440\u0456\u044F \u043F\u043B\u0430\u0442\u0438", placeholder: "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440", leftSection: _jsx(IconCpu, { size: 16 }), value: serial, onChange: (event) => setSerial(event.currentTarget.value), style: { flex: 1, minWidth: 200 }, size: "md" }), _jsx(Button, { type: "submit", size: "md", leftSection: _jsx(IconSearch, { size: 16 }), children: "\u0417\u043D\u0430\u0439\u0442\u0438" })] }) }) })] }), _jsxs(Grid, { gutter: "lg", children: [_jsx(Grid.Col, { span: { base: 12, md: 6 }, children: _jsxs(Stack, { gap: "sm", children: [_jsx(Title, { order: 4, children: "\u0414\u043E \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0438 \u043A\u043B\u0456\u0454\u043D\u0442\u0430\u043C" }), _jsx(Shipments, {})] }) }), _jsx(Grid.Col, { span: { base: 12, md: 6 }, children: _jsxs(Stack, { gap: "sm", children: [_jsx(Title, { order: 4, children: "\u041F\u0435\u0440\u0435\u0440\u043E\u0431\u043A\u0438 \u0432 \u0440\u043E\u0431\u043E\u0442\u0456" }), inWork.length === 0 ? (_jsx(Text, { c: "dimmed", size: "sm", children: reworks.isLoading ? 'Завантаження…' : 'Немає посилок у роботі' })) : (inWork.map((item) => (_jsx(Card, { withBorder: true, padding: "sm", radius: "md", children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", children: [_jsxs(Stack, { gap: 0, style: { minWidth: 0 }, children: [_jsxs(Text, { fw: 700, ff: "monospace", size: "sm", children: ["\u2116", item.trackingNumberIn] }), _jsxs(Text, { size: "xs", c: "dimmed", lineClamp: 1, children: [item.productName, " \u00B7 ", item.quantity, " \u0448\u0442"] })] }), _jsx(OrderStatusBadge, { status: item.status, active: item.activeOperationStatus })] }) }, item.id))))] }) })] })] }));
}
