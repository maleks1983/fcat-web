import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, Paper, Skeleton, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconBox } from '@tabler/icons-react';
import { Link } from 'react-router';
import { keys, ordersApi } from '../api/endpoints';
import { OrderStatusBadge } from './common';
/** Customer parcels whose rework is done and that must be sent back, with their boxes. */
export function Shipments({ includeInProgress = false }) {
    const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });
    if (reworks.isLoading)
        return _jsx(Skeleton, { height: 90, radius: "lg" });
    const list = (reworks.data ?? []).filter((item) => includeInProgress || item.status === 'AWAITING_SHIPMENT');
    if (list.length === 0) {
        return (_jsx(Text, { c: "dimmed", size: "sm", children: "\u041F\u043E\u0441\u0438\u043B\u043E\u043A, \u0449\u043E \u0447\u0435\u043A\u0430\u044E\u0442\u044C \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0438, \u043D\u0435\u043C\u0430\u0454" }));
    }
    return (_jsx(Stack, { gap: "xs", children: list.map((item) => (_jsx(Paper, { withBorder: true, radius: "md", p: "sm", children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", align: "flex-start", children: [_jsxs(Stack, { gap: 2, style: { minWidth: 0 }, children: [_jsxs(Text, { fw: 700, ff: "monospace", size: "sm", children: ["\u2116", item.trackingNumberIn] }), _jsxs(Text, { size: "xs", c: "dimmed", lineClamp: 1, children: [item.productName, " \u00B7 ", item.quantity, " \u0448\u0442"] }), item.boxIds && item.boxIds.length > 0 && (_jsx(Group, { gap: 4, mt: 4, children: item.boxIds.map((boxId) => (_jsx(Badge, { component: Link, to: `/box/${boxId}`, variant: "outline", color: "gray", tt: "none", leftSection: _jsx(IconBox, { size: 11 }), style: { cursor: 'pointer' }, children: boxId }, boxId))) }))] }), _jsxs(Stack, { gap: 6, align: "flex-end", children: [_jsx(OrderStatusBadge, { status: item.status, active: item.activeOperationStatus }), _jsx(Button, { component: Link, to: `/orders?open=${item.id}`, size: "compact-xs", variant: "light", rightSection: _jsx(IconArrowRight, { size: 12 }), children: "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438" })] })] }) }, item.id))) }));
}
