import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Accordion, Badge, Button, Group, Progress, SegmentedControl, Stack, Table, Text, } from '@mantine/core';
import { WorkBadge } from './common';
import { WORK_COLORS, WORK_LABELS } from '../lib/labels';
import { formatTime } from '../lib/format';
const ROWS_PER_GROUP = 8;
const WORK_ORDER = Object.keys(WORK_LABELS);
const stateOf = (plan) => plan.completed ? 'done' : plan.started ? 'active' : 'waiting';
function StateBadge({ plan }) {
    const state = stateOf(plan);
    if (state === 'done')
        return _jsx(Badge, { color: "green", variant: "light", tt: "none", children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u043E" });
    if (state === 'active')
        return _jsx(Badge, { color: "slate", tt: "none", children: "\u0412 \u0440\u043E\u0431\u043E\u0442\u0456" });
    return _jsx(Badge, { color: "gray", variant: "light", tt: "none", children: "\u041E\u0447\u0456\u043A\u0443\u0454" });
}
/**
 * The day's plan for the admin: one block per kind of work with its progress, the tasks
 * inside it as a compact table. Read-only: the admin watches, workers take tasks.
 */
export function PlanOverview({ plans }) {
    const [filter, setFilter] = useState('all');
    const groups = useMemo(() => {
        const map = new Map();
        for (const plan of plans) {
            const key = plan.status ?? 'OTHER';
            map.set(key, [...(map.get(key) ?? []), plan]);
        }
        return [...map.entries()]
            .sort(([a], [b]) => order(a) - order(b))
            .map(([status, items]) => {
            const qty = (p) => p.actualQuantity ?? p.quantity ?? 0;
            const total = items.reduce((sum, p) => sum + (p.quantity ?? 0), 0);
            const done = items.filter((p) => p.completed).reduce((sum, p) => sum + qty(p), 0);
            const active = items.filter((p) => p.started && !p.completed).reduce((sum, p) => sum + (p.quantity ?? 0), 0);
            return {
                status,
                items: items.filter((p) => filter === 'all' || stateOf(p) === filter),
                all: items,
                total,
                done,
                active,
                waitingCount: items.filter((p) => stateOf(p) === 'waiting').length,
                activeCount: items.filter((p) => stateOf(p) === 'active').length,
                doneCount: items.filter((p) => stateOf(p) === 'done').length,
            };
        });
    }, [plans, filter]);
    const [expanded, setExpanded] = useState([]);
    const [showAll, setShowAll] = useState({});
    return (_jsxs(Stack, { gap: "sm", children: [_jsx(SegmentedControl, { value: filter, onChange: (value) => setFilter(value), data: [
                    { value: 'all', label: `Усі ${plans.length}` },
                    { value: 'waiting', label: `Очікують ${plans.filter((p) => stateOf(p) === 'waiting').length}` },
                    { value: 'active', label: `В роботі ${plans.filter((p) => stateOf(p) === 'active').length}` },
                    { value: 'done', label: `Виконані ${plans.filter((p) => stateOf(p) === 'done').length}` },
                ], w: { base: '100%', sm: 'auto' }, style: { alignSelf: 'flex-start' } }), _jsx(Accordion, { multiple: true, variant: "separated", radius: "lg", value: expanded, onChange: setExpanded, chevronPosition: "right", children: groups.map((group) => {
                    const color = WORK_COLORS[group.status] ?? 'gray';
                    const rows = showAll[group.status] ? group.items : group.items.slice(0, ROWS_PER_GROUP);
                    return (_jsxs(Accordion.Item, { value: group.status, children: [_jsx(Accordion.Control, { children: _jsxs(Stack, { gap: 6, children: [_jsxs(Group, { justify: "space-between", wrap: "wrap", gap: "xs", children: [_jsxs(Group, { gap: "xs", children: [_jsx(WorkBadge, { status: group.status }), _jsxs(Text, { fw: 700, children: [group.done, " / ", group.total, " \u0448\u0442"] })] }), _jsxs(Group, { gap: 6, children: [group.waitingCount > 0 && (_jsxs(Badge, { variant: "light", color: "gray", tt: "none", children: ["\u043E\u0447\u0456\u043A\u0443\u0454 ", group.waitingCount] })), group.activeCount > 0 && (_jsxs(Badge, { variant: "light", color: "slate", tt: "none", children: ["\u0432 \u0440\u043E\u0431\u043E\u0442\u0456 ", group.activeCount] })), group.doneCount > 0 && (_jsxs(Badge, { variant: "light", color: "green", tt: "none", children: ["\u0433\u043E\u0442\u043E\u0432\u043E ", group.doneCount] }))] })] }), _jsxs(Progress.Root, { size: "md", radius: "xl", children: [_jsx(Progress.Section, { value: pct(group.done, group.total), color: color }), _jsx(Progress.Section, { value: pct(group.active, group.total), color: color, style: { opacity: 0.35 } })] })] }) }), _jsxs(Accordion.Panel, { children: [group.items.length === 0 ? (_jsx(Text, { c: "dimmed", size: "sm", children: "\u041D\u0435\u043C\u0430\u0454 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u0437 \u0442\u0430\u043A\u0438\u043C \u0441\u0442\u0430\u043D\u043E\u043C" })) : (_jsx(Table.ScrollContainer, { minWidth: 0, children: _jsx(Table, { verticalSpacing: 6, highlightOnHover: true, className: "fit-table", "data-scroll": true, children: _jsx(Table.Tbody, { children: rows.map((plan) => (_jsxs(Table.Tr, { children: [_jsxs(Table.Td, { children: [_jsx(Text, { size: "sm", fw: 500, children: plan.productName }), plan.rework && (_jsxs(Text, { size: "xs", c: "orange", children: ["\u043F\u0435\u0440\u0435\u0440\u043E\u0431\u043A\u0430 \u2116", plan.trackingNumberIn ?? plan.orderRequestId] }))] }), _jsx(Table.Td, { ta: "right", fw: 700, children: plan.actualQuantity ?? plan.quantity }), _jsx(Table.Td, { children: _jsx(StateBadge, { plan: plan }) }), _jsxs(Table.Td, { children: [_jsx(Text, { size: "sm", children: plan.startedBy ?? '—' }), plan.startedAt && (_jsx(Text, { size: "xs", c: "dimmed", children: plan.completedAt
                                                                        ? `${formatTime(plan.startedAt)}–${formatTime(plan.completedAt)}`
                                                                        : `з ${formatTime(plan.startedAt)}` }))] })] }, plan.id))) }) }) })), group.items.length > ROWS_PER_GROUP && (_jsx(Button, { variant: "subtle", size: "xs", mt: "xs", onClick: () => setShowAll((value) => ({ ...value, [group.status]: !value[group.status] })), children: showAll[group.status] ? 'Згорнути' : `Показати всі (${group.items.length})` }))] })] }, group.status));
                }) })] }));
}
function order(status) {
    const index = WORK_ORDER.indexOf(status);
    return index < 0 ? 99 : index;
}
function pct(part, total) {
    return total > 0 ? Math.min(100, (part / total) * 100) : 0;
}
