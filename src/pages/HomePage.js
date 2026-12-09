import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Grid, Group, Modal, ScrollArea, SegmentedControl, SimpleGrid, Skeleton, Stack, Text, TextInput, Title, } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { IconArrowRight, IconCalendarCheck, IconCircleCheck, IconCpu, IconLock, IconMoodSmile, IconPlayerPlay, IconSearch, IconTruck, IconUsersGroup, } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { boardsApi, keys, ordersApi, plansApi, shiftsApi } from '../api/endpoints';
import { useAuth } from '../auth/auth';
import { StatCard } from '../components/common';
import { EmptyState, Section } from '../components/Section';
import { PlanOverview } from '../components/PlanOverview';
import { Shipments } from '../components/Shipments';
import { FlashedToday } from '../components/FlashedToday';
import { ShiftCard } from '../components/ShiftCard';
import { TaskCard } from '../components/TaskCard';
import { TaskList } from '../components/TaskList';
import { formatNumber, formatTime, today } from '../lib/format';
import { useNewTaskAlert } from '../lib/useNewTaskAlert';
import { workLabel } from '../lib/labels';
function greeting() {
    const hour = dayjs().hour();
    if (hour < 5)
        return 'Доброї ночі';
    if (hour < 12)
        return 'Доброго ранку';
    if (hour < 18)
        return 'Доброго дня';
    return 'Доброго вечора';
}
function Greeting({ subtitle }) {
    const { user } = useAuth();
    const firstName = user?.fullName.split(' ')[1] ?? user?.fullName;
    return (_jsxs(Stack, { gap: 2, children: [_jsxs(Title, { order: 2, fz: { base: 22, sm: 28 }, children: [greeting(), ", ", firstName, "!"] }), _jsxs(Text, { c: "dimmed", children: [_jsx(Text, { span: true, tt: "capitalize", children: dayjs().format('dddd, D MMMM') }), subtitle ? ` · ${subtitle}` : ''] })] }));
}
export default function HomePage() {
    const { isAdmin, isWorker } = useAuth();
    const [view, setView] = useLocalStorage({ key: 'fcat.home-view', defaultValue: 'admin' });
    // Someone who is both admin and worker chooses which home to see.
    if (isAdmin && isWorker) {
        return (_jsxs(Stack, { gap: "lg", children: [_jsx(SegmentedControl, { value: view, onChange: (value) => setView(value), data: [
                        { value: 'admin', label: 'Огляд виробництва' },
                        { value: 'worker', label: 'Моя зміна' },
                    ], style: { alignSelf: 'flex-start' } }), view === 'admin' ? _jsx(AdminHome, {}) : _jsx(WorkerHome, {})] }));
    }
    return isAdmin ? _jsx(AdminHome, {}) : _jsx(WorkerHome, {});
}
/* ───────────────────────────── worker ───────────────────────────── */
function WorkerHome() {
    const { hasRole } = useAuth();
    const date = today();
    const todayPlans = useQuery({ queryKey: keys.plans('date', date), queryFn: () => plansApi.list({ date }) });
    const myActive = useQuery({ queryKey: keys.plans('my-active'), queryFn: plansApi.myActive });
    const myDone = useQuery({ queryKey: keys.plans('my-completed', date), queryFn: () => plansApi.myCompleted(date) });
    const available = useMemo(() => (todayPlans.data ?? []).filter((plan) => !plan.started && !plan.completed), [todayPlans.data]);
    // A worker does one task at a time: other tasks stay hidden until the current one is closed.
    const busy = (myActive.data?.length ?? 0) > 0;
    useNewTaskAlert(todayPlans.data ? available : undefined, !busy && !myActive.isLoading);
    const doneQty = (myDone.data ?? []).reduce((sum, p) => sum + (p.actualQuantity ?? p.quantity ?? 0), 0);
    return (_jsxs(Stack, { gap: "xl", children: [_jsx(Greeting, {}), _jsxs(SimpleGrid, { cols: { base: 1, md: 2 }, children: [_jsx(ShiftCard, {}), _jsx(Card, { withBorder: true, radius: "lg", padding: "md", component: Link, to: "/my-work", children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", h: "100%", children: [_jsxs(Group, { gap: "md", wrap: "nowrap", children: [_jsx(IconCircleCheck, { size: 40, stroke: 1.4, color: "var(--mantine-color-teal-6)" }), _jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u043E \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456" }), _jsx(Text, { fz: 22, fw: 800, children: myDone.isLoading ? '…' : `${myDone.data?.length ?? 0} завд. · ${formatNumber(doneQty)} шт` })] })] }), _jsx(IconArrowRight, { size: 18, color: "var(--mantine-color-dimmed)" })] }) })] }), (myActive.isLoading || (myActive.data?.length ?? 0) > 0) && (_jsx(Section, { title: "\u041C\u043E\u0457 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0432 \u0440\u043E\u0431\u043E\u0442\u0456", count: myActive.data?.length, children: myActive.isLoading ? (_jsx(Skeleton, { height: 160, radius: "lg" })) : (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, xl: 3 }, children: myActive.data.map((plan) => (_jsx(TaskCard, { plan: plan, mode: "active" }, plan.id))) })) })), busy ? (_jsx(Card, { withBorder: true, radius: "lg", padding: "lg", children: _jsxs(Group, { gap: "md", wrap: "nowrap", children: [_jsx(IconLock, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)", style: { flex: 'none' } }), _jsxs(Stack, { gap: 2, children: [_jsx(Text, { fw: 600, children: "\u0421\u043F\u043E\u0447\u0430\u0442\u043A\u0443 \u0437\u0430\u0432\u0435\u0440\u0448\u0456\u0442\u044C \u043F\u043E\u0442\u043E\u0447\u043D\u0435 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F" }), _jsx(Text, { size: "sm", c: "dimmed", children: "\u041D\u043E\u0432\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0437'\u044F\u0432\u043B\u044F\u0442\u044C\u0441\u044F \u0442\u0443\u0442, \u0449\u043E\u0439\u043D\u043E \u0432\u0438 \u043D\u0430\u0442\u0438\u0441\u043D\u0435\u0442\u0435 \u00AB\u0413\u043E\u0442\u043E\u0432\u043E\u00BB \u0430\u0431\u043E \u043F\u0435\u0440\u0435\u0434\u0430\u0441\u0442\u0435 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F." })] })] }) })) : (_jsx(Section, { title: "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F", count: todayPlans.data ? available.length : undefined, children: todayPlans.isLoading || myActive.isLoading ? (_jsx(Skeleton, { height: 220, radius: "lg" })) : available.length ? (_jsx(TaskList, { plans: available, canTake: true })) : (_jsx(EmptyState, { icon: _jsx(IconMoodSmile, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u0412\u0456\u043B\u044C\u043D\u0438\u0445 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u0437\u0430\u0440\u0430\u0437 \u043D\u0435\u043C\u0430\u0454. \u041C\u0438 \u043F\u043E\u0432\u0456\u0434\u043E\u043C\u0438\u043C\u043E, \u0449\u043E\u0439\u043D\u043E \u0437'\u044F\u0432\u043B\u044F\u0442\u044C\u0441\u044F \u043D\u043E\u0432\u0456." })) })), hasRole('WAREHOUSE_KEEPER') && (_jsx(Section, { title: "\u041F\u043E\u0441\u0438\u043B\u043A\u0438 \u0434\u043E \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0438", children: _jsx(Shipments, {}) }))] }));
}
/* ───────────────────────────── admin ───────────────────────────── */
const SHIFT_PREVIEW = 8;
/** Who is on shift, and what each one is doing. Stays short however many people are on shift. */
function OnShiftCard({ shifts, loading, plans }) {
    const [opened, setOpened] = useState(false);
    const rows = useMemo(() => {
        // Tasks in progress, by the id of the worker. Older tasks have no id, only the name.
        const byUserId = new Map();
        const byName = new Map();
        for (const plan of plans) {
            if (!plan.started || plan.completed)
                continue;
            if (plan.startedByUserId)
                byUserId.set(plan.startedByUserId, plan);
            else if (plan.startedBy)
                byName.set(plan.startedBy, plan);
        }
        return (shifts ?? [])
            .map((shift) => ({
            id: shift.id,
            name: shift.userName ?? '—',
            startedAt: shift.startedAt,
            task: byUserId.get(shift.userId) ?? (shift.userName ? byName.get(shift.userName) : undefined) ?? null,
        }))
            // Free people first: they are the ones who may need a task.
            .sort((a, b) => Number(Boolean(a.task)) - Number(Boolean(b.task)) || a.name.localeCompare(b.name, 'uk'));
    }, [shifts, plans]);
    const busy = rows.filter((row) => row.task).length;
    return (_jsxs(Card, { withBorder: true, padding: "md", children: [_jsxs(Group, { justify: "space-between", mb: "sm", wrap: "nowrap", children: [_jsx(Title, { order: 5, children: "\u0425\u0442\u043E \u043D\u0430 \u0437\u043C\u0456\u043D\u0456" }), rows.length > 0 && (_jsxs(Group, { gap: 6, wrap: "nowrap", children: [_jsxs(Badge, { variant: "light", color: "slate", tt: "none", children: ["\u0432 \u0440\u043E\u0431\u043E\u0442\u0456 ", busy] }), _jsxs(Badge, { variant: "light", color: "gray", tt: "none", children: ["\u0432\u0456\u043B\u044C\u043D\u0456 ", rows.length - busy] })] }))] }), rows.length ? (_jsxs(Stack, { gap: 6, children: [rows.slice(0, SHIFT_PREVIEW).map((row) => (_jsx(ShiftLine, { row: row }, row.id))), rows.length > SHIFT_PREVIEW && (_jsxs(Button, { variant: "subtle", size: "xs", onClick: () => setOpened(true), children: ["\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0432\u0441\u0456\u0445 (", rows.length, ")"] }))] })) : (_jsx(Text, { c: "dimmed", size: "sm", children: loading ? 'Завантаження…' : 'Ніхто не на зміні' })), opened && _jsx(ShiftListModal, { rows: rows, onClose: () => setOpened(false) })] }));
}
function ShiftLine({ row }) {
    return (_jsxs(Group, { justify: "space-between", wrap: "nowrap", gap: "xs", children: [_jsxs(Stack, { gap: 0, style: { minWidth: 0 }, children: [_jsx(Text, { size: "sm", lineClamp: 1, children: row.name }), _jsx(Text, { size: "xs", c: row.task ? undefined : 'dimmed', lineClamp: 1, children: row.task ? `${workLabel(row.task.status)} · ${row.task.productName ?? ''}` : 'без завдання' })] }), _jsxs(Text, { size: "xs", c: "dimmed", style: { flex: 'none' }, children: ["\u0437 ", formatTime(row.startedAt)] })] }));
}
function ShiftListModal({ rows, onClose }) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const needle = query.trim().toLowerCase();
    const shown = rows.filter((row) => (filter === 'all' || (filter === 'busy') === Boolean(row.task)) &&
        (!needle || row.name.toLowerCase().includes(needle)));
    return (_jsx(Modal, { opened: true, onClose: onClose, title: `На зміні: ${rows.length}`, size: "md", children: _jsxs(Stack, { gap: "sm", children: [_jsx(TextInput, { placeholder: "\u041F\u043E\u0448\u0443\u043A \u0437\u0430 \u043F\u0440\u0456\u0437\u0432\u0438\u0449\u0435\u043C", leftSection: _jsx(IconSearch, { size: 16 }), value: query, onChange: (event) => setQuery(event.currentTarget.value), "data-autofocus": true }), _jsx(SegmentedControl, { fullWidth: true, value: filter, onChange: (value) => setFilter(value), data: [
                        { value: 'all', label: `Усі ${rows.length}` },
                        { value: 'busy', label: `В роботі ${rows.filter((r) => r.task).length}` },
                        { value: 'free', label: `Вільні ${rows.filter((r) => !r.task).length}` },
                    ] }), _jsx(ScrollArea.Autosize, { mah: "60vh", children: _jsxs(Stack, { gap: 8, pr: "sm", children: [shown.map((row) => (_jsx(ShiftLine, { row: row }, row.id))), !shown.length && (_jsx(Text, { c: "dimmed", size: "sm", ta: "center", py: "md", children: "\u041D\u0456\u043A\u043E\u0433\u043E \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" }))] }) })] }) }));
}
function AdminHome() {
    const { isSuperAdmin } = useAuth();
    const date = today();
    const plans = useQuery({ queryKey: keys.plans('date', date), queryFn: () => plansApi.list({ date }) });
    const summary = useQuery({ queryKey: keys.boxes('today-summary'), queryFn: boardsApi.todaySummary });
    const shifts = useQuery({ queryKey: keys.shifts('active-all'), queryFn: shiftsApi.activeAll });
    const reworks = useQuery({ queryKey: keys.reworks, queryFn: ordersApi.homeReworks });
    const list = plans.data ?? [];
    const total = list.length;
    const inWork = list.filter((p) => p.started && !p.completed).length;
    const waiting = list.filter((p) => !p.started && !p.completed).length;
    const done = list.filter((p) => p.completed).length;
    const flashed = (summary.data ?? []).reduce((sum, row) => sum + Number(row.quantity), 0);
    const toShip = (reworks.data ?? []).filter((r) => r.status === 'AWAITING_SHIPMENT').length;
    return (_jsxs(Stack, { gap: "lg", children: [_jsxs(Group, { justify: "space-between", align: "flex-end", wrap: "wrap", children: [_jsx(Greeting, { subtitle: "\u043E\u0433\u043B\u044F\u0434 \u0432\u0438\u0440\u043E\u0431\u043D\u0438\u0446\u0442\u0432\u0430" }), isSuperAdmin && (_jsx(Button, { component: Link, to: "/admin/plans", variant: "light", rightSection: _jsx(IconArrowRight, { size: 16 }), children: "\u041A\u0435\u0440\u0443\u0432\u0430\u0442\u0438 \u043F\u043B\u0430\u043D\u043E\u043C" }))] }), _jsxs(SimpleGrid, { cols: { base: 2, md: 3, xl: 5 }, children: [_jsx(StatCard, { label: "\u0417\u0430\u0432\u0434\u0430\u043D\u044C \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456", value: plans.isLoading ? '…' : total, hint: `очікує ${waiting} · виконано ${done}`, icon: _jsx(IconCalendarCheck, { size: 24 }) }), _jsx(StatCard, { label: "\u0412 \u0440\u043E\u0431\u043E\u0442\u0456", value: plans.isLoading ? '…' : inWork, icon: _jsx(IconPlayerPlay, { size: 24 }), color: "slate" }), _jsx(StatCard, { label: "\u041F\u0440\u043E\u0448\u0438\u0442\u043E \u043F\u043B\u0430\u0442", value: summary.isLoading ? '…' : formatNumber(flashed), hint: "\u0437\u0430 \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456", icon: _jsx(IconCpu, { size: 24 }), color: "violet" }), _jsx(StatCard, { label: "\u041D\u0430 \u0437\u043C\u0456\u043D\u0456", value: shifts.isLoading ? '…' : shifts.data?.length ?? 0, hint: "\u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0456\u0432", icon: _jsx(IconUsersGroup, { size: 24 }), color: "teal" }), _jsx(StatCard, { label: "\u0414\u043E \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0438", value: reworks.isLoading ? '…' : toShip, hint: "\u043F\u043E\u0441\u0438\u043B\u043E\u043A", icon: _jsx(IconTruck, { size: 24 }), color: "pink" })] }), _jsxs(Grid, { gutter: "lg", children: [_jsx(Grid.Col, { span: { base: 12, lg: 8 }, children: _jsx(Section, { title: "\u041F\u043B\u0430\u043D \u043D\u0430 \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456", children: plans.isLoading ? (_jsx(Skeleton, { height: 240, radius: "lg" })) : total ? (_jsx(PlanOverview, { plans: list })) : (_jsx(EmptyState, { icon: _jsx(IconCalendarCheck, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u041D\u0430 \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u043D\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u043E" })) }) }), _jsx(Grid.Col, { span: { base: 12, lg: 4 }, children: _jsxs(Stack, { gap: "lg", children: [_jsx(OnShiftCard, { shifts: shifts.data, loading: shifts.isLoading, plans: list }), _jsx(FlashedToday, {}), _jsxs(Card, { withBorder: true, padding: "md", children: [_jsx(Title, { order: 5, mb: "sm", children: "\u041E\u0447\u0456\u043A\u0443\u044E\u0442\u044C \u0432\u0456\u0434\u043F\u0440\u0430\u0432\u043A\u0438" }), _jsx(Shipments, {})] })] }) })] })] }));
}
