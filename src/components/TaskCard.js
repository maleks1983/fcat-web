import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Badge, Button, Card, Group, Modal, NumberInput, Select, Stack, Text, } from '@mantine/core';
import { IconArrowsSplit, IconBox, IconCheck, IconPlayerPlay, IconTruckDelivery, } from '@tabler/icons-react';
import { keys, plansApi } from '../api/endpoints';
import { WorkBadge } from './common';
import { Comment } from './Comment';
import { formatDateTime, formatTime } from '../lib/format';
import { useAction } from '../lib/mutations';
const PLAN_KEYS = [['plans'], ['journal'], keys.orders];
/** A production task as a worker sees it: what to do, and the button for the next step. */
export function TaskCard({ plan, mode }) {
    const [completing, setCompleting] = useState(false);
    const [splitting, setSplitting] = useState(false);
    const start = useAction((id) => plansApi.start(id), {
        invalidate: PLAN_KEYS,
        success: 'Завдання взято в роботу',
    });
    return (_jsxs(Card, { withBorder: true, padding: "md", radius: "lg", children: [_jsxs(Group, { justify: "space-between", align: "flex-start", wrap: "nowrap", mb: "xs", children: [_jsxs(Stack, { gap: 4, style: { minWidth: 0 }, children: [_jsxs(Group, { gap: 6, children: [_jsx(WorkBadge, { status: plan.status }), plan.rework && (_jsxs(Badge, { color: "orange", variant: "outline", tt: "none", leftSection: _jsx(IconTruckDelivery, { size: 12 }), children: ["\u2116", plan.trackingNumberIn ?? plan.orderRequestId] })), plan.boxId && (_jsxs(Badge, { component: Link, to: `/box/${plan.boxId}`, color: "gray", variant: "outline", tt: "none", leftSection: _jsx(IconBox, { size: 12 }), style: { cursor: 'pointer' }, children: ["\u043A\u043E\u0440\u043E\u0431\u043A\u0430 ", plan.boxId] }))] }), _jsx(Text, { fw: 700, fz: "lg", lh: 1.25, children: plan.productName ?? 'Без продукту' })] }), _jsxs(Stack, { gap: 0, align: "flex-end", style: { flex: 'none' }, children: [_jsx(Text, { fz: 28, fw: 800, lh: 1, children: plan.actualQuantity ?? plan.quantity ?? 0 }), _jsx(Text, { size: "xs", c: "dimmed", children: "\u0448\u0442" })] })] }), _jsxs(Stack, { gap: 2, mb: "sm", children: [plan.testType && (_jsxs(Text, { size: "sm", c: "dimmed", children: ["\u0422\u0438\u043F \u0442\u0435\u0441\u0442\u0443\u0432\u0430\u043D\u043D\u044F: ", plan.testType === 'SPECIAL' ? 'спецтест' : 'звичайний тест'] })), plan.status === 'AWAITING_TESTING' && plan.middlePositionTest && (_jsx(Text, { size: "sm", c: "orange", children: "\u0422\u0435\u0441\u0442 \u0441\u0435\u0440\u0435\u0434\u043D\u044C\u043E\u0433\u043E \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u043D\u044F" })), plan.caseViewUrl && (_jsx(Anchor, { href: plan.caseViewUrl, target: "_blank", size: "sm", children: "\u0412\u0438\u0433\u043B\u044F\u0434 \u043A\u043E\u0440\u043F\u0443\u0441\u0443" })), plan.comment && (_jsx(Comment, { text: plan.comment, lines: 0 })), mode === 'active' && plan.startedAt && (_jsxs(Text, { size: "xs", c: "dimmed", children: ["\u041F\u043E\u0447\u0430\u0442\u043E \u043E ", formatTime(plan.startedAt)] })), mode === 'done' && plan.completedAt && (_jsxs(Text, { size: "xs", c: "dimmed", children: ["\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E ", formatDateTime(plan.completedAt)] }))] }), mode === 'available' && (_jsx(Button, { fullWidth: true, size: "md", leftSection: _jsx(IconPlayerPlay, { size: 18 }), loading: start.pending, onClick: () => start.run(plan.id).catch(() => undefined), children: "\u0412\u0437\u044F\u0442\u0438 \u0432 \u0440\u043E\u0431\u043E\u0442\u0443" })), mode === 'active' && (_jsxs(Group, { grow: true, gap: "xs", children: [_jsx(Button, { size: "md", variant: "default", leftSection: _jsx(IconArrowsSplit, { size: 18 }), onClick: () => setSplitting(true), children: "\u041F\u043E\u0434\u0456\u043B\u0438\u0442\u0438" }), _jsx(Button, { size: "md", color: "teal", leftSection: _jsx(IconCheck, { size: 18 }), onClick: () => setCompleting(true), children: "\u0413\u043E\u0442\u043E\u0432\u043E" })] })), completing && _jsx(CompleteModal, { plan: plan, onClose: () => setCompleting(false) }), splitting && _jsx(SplitModal, { plan: plan, onClose: () => setSplitting(false) })] }));
}
function CompleteModal({ plan, onClose }) {
    const [quantity, setQuantity] = useState(plan.quantity ?? 0);
    const complete = useAction(({ id, actual }) => plansApi.complete(id, actual), { invalidate: [...PLAN_KEYS, ['shifts']], success: 'Завдання виконано' });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F", centered: true, children: _jsxs(Stack, { children: [_jsxs(Text, { size: "sm", children: [plan.productName, ". \u0421\u043A\u0456\u043B\u044C\u043A\u0438 \u0444\u0430\u043A\u0442\u0438\u0447\u043D\u043E \u0437\u0440\u043E\u0431\u043B\u0435\u043D\u043E?"] }), _jsx(NumberInput, { label: "\u0424\u0430\u043A\u0442\u0438\u0447\u043D\u0430 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", min: 0, max: plan.quantity ?? undefined, size: "md", value: quantity, onChange: (value) => setQuantity(value === '' ? '' : Number(value)), "data-autofocus": true }), _jsxs(Group, { justify: "flex-end", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { color: "teal", loading: complete.pending, onClick: async () => {
                                try {
                                    await complete.run({
                                        id: plan.id,
                                        actual: quantity === '' || quantity === plan.quantity ? null : Number(quantity),
                                    });
                                    onClose();
                                }
                                catch {
                                    /* shown */
                                }
                            }, children: "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438" })] })] }) }));
}
function SplitModal({ plan, onClose }) {
    const assignees = useQuery({ queryKey: keys.plans('assignees'), queryFn: plansApi.assignees });
    const [quantity, setQuantity] = useState(Math.floor((plan.quantity ?? 0) / 2) || '');
    const [target, setTarget] = useState(null);
    const split = useAction(({ qty, user }) => plansApi.split(plan.id, qty, user), { invalidate: PLAN_KEYS, success: 'Частину завдання передано' });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: "\u041F\u0435\u0440\u0435\u0434\u0430\u0442\u0438 \u0447\u0430\u0441\u0442\u0438\u043D\u0443 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F", centered: true, children: _jsxs(Stack, { children: [_jsx(Text, { size: "sm", c: "dimmed", children: "\u0412\u043A\u0430\u0436\u0456\u0442\u044C, \u0441\u043A\u0456\u043B\u044C\u043A\u0438 \u0448\u0442\u0443\u043A \u0456 \u043A\u043E\u043C\u0443 \u043F\u0435\u0440\u0435\u0434\u0430\u0442\u0438. \u0423 \u0432\u0430\u0441 \u0437\u0430\u043B\u0438\u0448\u0438\u0442\u044C\u0441\u044F \u0440\u0435\u0448\u0442\u0430." }), _jsx(Select, { label: "\u041A\u043E\u043C\u0443", size: "md", searchable: true, data: (assignees.data ?? []).map((user) => ({ value: user.username, label: user.displayName })), value: target, onChange: setTarget, nothingFoundMessage: assignees.isLoading ? 'Завантаження…' : 'Нікого не знайдено' }), _jsx(NumberInput, { label: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C", size: "md", min: 1, max: (plan.quantity ?? 1) - 1, value: quantity, onChange: (value) => setQuantity(value === '' ? '' : Number(value)) }), _jsxs(Group, { justify: "flex-end", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { disabled: !target || !quantity, loading: split.pending, onClick: async () => {
                                try {
                                    await split.run({ qty: Number(quantity), user: target });
                                    onClose();
                                }
                                catch {
                                    /* shown */
                                }
                            }, children: "\u041F\u0435\u0440\u0435\u0434\u0430\u0442\u0438" })] })] }) }));
}
