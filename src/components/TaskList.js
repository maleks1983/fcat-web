import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Badge, Box, Button, Chip, Group, Paper, ScrollArea, Stack, Text, TextInput, } from '@mantine/core';
import { IconBox, IconPlayerPlay, IconSearch, IconTruckDelivery } from '@tabler/icons-react';
import { plansApi, keys } from '../api/endpoints';
import { WorkBadge } from './common';
import { Comment } from './Comment';
import { WORK_LABELS, workLabel } from '../lib/labels';
import { matchesSearch } from '../lib/format';
import { useAction } from '../lib/mutations';
import classes from './TaskList.module.css';
const PAGE = 10;
const WORK_ORDER = Object.keys(WORK_LABELS);
/**
 * Tasks a worker can take, as compact rows: filter by kind of work, search, and "show more",
 * so that 20 or 100 tasks stay a short, scannable list instead of a wall of cards.
 */
export function TaskList({ plans, canTake }) {
    const [work, setWork] = useState('all');
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(PAGE);
    const counts = useMemo(() => {
        const result = new Map();
        for (const plan of plans)
            result.set(plan.status ?? '', (result.get(plan.status ?? '') ?? 0) + 1);
        return [...result.entries()].sort(([a], [b]) => indexOf(a) - indexOf(b));
    }, [plans]);
    const filtered = useMemo(() => plans
        .filter((plan) => work === 'all' || plan.status === work)
        .filter((plan) => matchesSearch(search, plan.productName, plan.trackingNumberIn, plan.boxId, plan.comment, workLabel(plan.status))), [plans, work, search]);
    const visible = filtered.slice(0, limit);
    return (_jsxs(Stack, { gap: "sm", children: [(counts.length > 1 || plans.length > PAGE) && (_jsxs(Group, { gap: "sm", wrap: "wrap", align: "center", children: [counts.length > 1 && (_jsx(ScrollArea, { type: "never", style: { maxWidth: '100%' }, children: _jsx(Chip.Group, { value: work, onChange: (value) => {
                                setWork(value);
                                setLimit(PAGE);
                            }, children: _jsxs(Group, { gap: 6, wrap: "nowrap", children: [_jsxs(Chip, { value: "all", size: "sm", variant: "light", children: ["\u0423\u0441\u0456 ", _jsx(Text, { span: true, c: "dimmed", size: "xs", ml: 4, children: plans.length })] }), counts.map(([status, count]) => (_jsxs(Chip, { value: status, size: "sm", variant: "light", children: [workLabel(status), " ", _jsx(Text, { span: true, c: "dimmed", size: "xs", ml: 4, children: count })] }, status)))] }) }) })), plans.length > PAGE && (_jsx(TextInput, { size: "sm", leftSection: _jsx(IconSearch, { size: 14 }), placeholder: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442, \u043A\u043E\u0440\u043E\u0431\u043A\u0430, \u0422\u0422\u041D", value: search, onChange: (event) => {
                            setSearch(event.currentTarget.value);
                            setLimit(PAGE);
                        }, style: { flex: 1, minWidth: 180, maxWidth: 300 } }))] })), _jsx(Paper, { withBorder: true, radius: "lg", className: classes.list, children: visible.length === 0 ? (_jsx(Text, { c: "dimmed", size: "sm", ta: "center", py: "lg", children: "\u041D\u0456\u0447\u043E\u0433\u043E \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" })) : (visible.map((plan) => _jsx(TaskRow, { plan: plan, canTake: canTake }, plan.id))) }), filtered.length > limit && (_jsxs(Button, { variant: "subtle", onClick: () => setLimit((value) => value + PAGE * 2), children: ["\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0449\u0435 (", filtered.length - limit, ")"] }))] }));
}
function indexOf(status) {
    const index = WORK_ORDER.indexOf(status);
    return index < 0 ? 99 : index;
}
function TaskRow({ plan, canTake }) {
    const start = useAction((id) => plansApi.start(id), {
        invalidate: [['plans'], ['journal'], keys.orders],
        success: 'Завдання взято в роботу',
    });
    return (_jsxs("div", { className: classes.row, children: [_jsxs("div", { className: classes.main, children: [_jsxs(Group, { gap: 6, wrap: "wrap", mb: 2, children: [_jsx(WorkBadge, { status: plan.status }), plan.rework && (_jsxs(Badge, { size: "sm", color: "orange", variant: "outline", tt: "none", leftSection: _jsx(IconTruckDelivery, { size: 11 }), children: ["\u2116", plan.trackingNumberIn ?? plan.orderRequestId] })), plan.boxId && (_jsx(Badge, { size: "sm", color: "gray", variant: "outline", tt: "none", leftSection: _jsx(IconBox, { size: 11 }), children: plan.boxId })), plan.middlePositionTest && (_jsx(Badge, { size: "sm", color: "orange", variant: "light", tt: "none", children: "\u0441\u0435\u0440. \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u043D\u044F" }))] }), _jsx(Text, { fw: 600, lh: 1.3, className: classes.name, children: plan.productName ?? 'Без продукту' }), plan.comment && (_jsx(Box, { mt: 4, children: _jsx(Comment, { text: plan.comment }) }))] }), _jsxs("div", { className: classes.qty, children: [_jsx(Text, { fw: 800, fz: 22, lh: 1, children: plan.quantity ?? 0 }), _jsx(Text, { size: "xs", c: "dimmed", children: "\u0448\u0442" })] }), canTake && (_jsx(Button, { className: classes.take, leftSection: _jsx(IconPlayerPlay, { size: 16 }), loading: start.pending, onClick: () => start.run(plan.id).catch(() => undefined), children: "\u0412\u0437\u044F\u0442\u0438" }))] }));
}
