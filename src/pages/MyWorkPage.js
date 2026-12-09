import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Card, Group, Progress, SimpleGrid, Skeleton, Stack, Table, Text, Title, } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconChevronLeft, IconChevronRight, IconClipboardCheck, IconClockHour4, IconMoodEmpty, IconTargetArrow, } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { journalApi, keys, plansApi, shiftsApi } from '../api/endpoints';
import { PageHeader, StatCard } from '../components/common';
import { ShiftCard } from '../components/ShiftCard';
import { TaskCard } from '../components/TaskCard';
import { TaskList } from '../components/TaskList';
import { formatDuration, formatNumber, today } from '../lib/format';
import { workLabel } from '../lib/labels';
import { EmptyState, Section } from '../components/Section';
export default function MyWorkPage() {
    const [date, setDate] = useState(today());
    const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
    const active = useQuery({ queryKey: keys.plans('my-active'), queryFn: plansApi.myActive });
    const completed = useQuery({
        queryKey: keys.plans('my-completed', date),
        queryFn: () => plansApi.myCompleted(date),
    });
    const from = dayjs(`${month}-01`);
    const completion = useQuery({
        queryKey: keys.journal('my', month),
        queryFn: () => journalApi.myCompletion(from.format('YYYY-MM-DD'), from.endOf('month').format('YYYY-MM-DD')),
    });
    const workedSeconds = useQuery({
        queryKey: keys.shifts('my-monthly-total', month),
        queryFn: () => shiftsApi.myMonthlyTotal(month),
    });
    const normative = (completion.data ?? []).reduce((sum, row) => sum + Number(row.normativeSeconds), 0);
    const worked = Number(workedSeconds.data ?? 0);
    const efficiency = worked > 0 ? Math.round((normative / worked) * 100) : null;
    return (_jsxs(Stack, { gap: "xl", children: [_jsx(PageHeader, { title: "\u041C\u043E\u044F \u0440\u043E\u0431\u043E\u0442\u0430", description: "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F, \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u0456 \u0440\u043E\u0431\u043E\u0447\u0438\u0439 \u0447\u0430\u0441" }), _jsx(SimpleGrid, { cols: { base: 1, md: 2 }, children: _jsx(ShiftCard, {}) }), _jsx(Section, { title: "\u0412 \u0440\u043E\u0431\u043E\u0442\u0456", count: active.data?.length, children: active.isLoading ? (_jsx(Skeleton, { height: 160, radius: "lg" })) : active.data?.length ? (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, xl: 3 }, children: active.data.map((plan) => (_jsx(TaskCard, { plan: plan, mode: "active" }, plan.id))) })) : (_jsx(EmptyState, { icon: _jsx(IconMoodEmpty, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u041D\u0435\u043C\u0430\u0454 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u0443 \u0440\u043E\u0431\u043E\u0442\u0456" })) }), _jsxs(Stack, { gap: "sm", children: [_jsxs(Group, { justify: "space-between", wrap: "wrap", children: [_jsx(Title, { order: 4, children: "\u041C\u0456\u0441\u044F\u0446\u044C" }), _jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => setMonth(dayjs(`${month}-01`).subtract(1, 'month').format('YYYY-MM')), "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u043C\u0456\u0441\u044F\u0446\u044C", children: _jsx(IconChevronLeft, { size: 16 }) }), _jsx(Text, { fw: 600, w: 140, ta: "center", tt: "capitalize", children: from.format('MMMM YYYY') }), _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => setMonth(dayjs(`${month}-01`).add(1, 'month').format('YYYY-MM')), disabled: month >= dayjs().format('YYYY-MM'), "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u043C\u0456\u0441\u044F\u0446\u044C", children: _jsx(IconChevronRight, { size: 16 }) })] })] }), _jsxs(SimpleGrid, { cols: { base: 1, xs: 3 }, children: [_jsx(StatCard, { label: "\u0412\u0456\u0434\u043F\u0440\u0430\u0446\u044C\u043E\u0432\u0430\u043D\u043E", value: workedSeconds.isLoading ? '…' : formatDuration(worked), icon: _jsx(IconClockHour4, { size: 24 }), color: "teal" }), _jsx(StatCard, { label: "\u0417\u0430 \u043D\u043E\u0440\u043C\u0430\u0442\u0438\u0432\u043E\u043C", value: completion.isLoading ? '…' : formatDuration(normative), icon: _jsx(IconClipboardCheck, { size: 24 }) }), _jsx(StatCard, { label: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u043D\u044F \u043D\u043E\u0440\u043C\u0438", value: efficiency === null ? '—' : `${efficiency}%`, icon: _jsx(IconTargetArrow, { size: 24 }), color: efficiency !== null && efficiency >= 100 ? 'green' : 'orange' })] }), efficiency !== null && (_jsx(Progress, { value: Math.min(efficiency, 100), color: efficiency >= 100 ? 'green' : 'orange', size: "sm", radius: "xl" })), (completion.data?.length ?? 0) > 0 && (_jsx(Card, { withBorder: true, padding: 0, children: _jsxs(Table, { verticalSpacing: "xs", horizontalSpacing: "md", className: "fit-table", children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [_jsx(Table.Th, { children: "\u0420\u043E\u0431\u043E\u0442\u0430" }), _jsx(Table.Th, { ta: "right", children: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C" }), _jsx(Table.Th, { ta: "right", children: "\u041D\u043E\u0440\u043C\u0430\u0442\u0438\u0432" })] }) }), _jsx(Table.Tbody, { children: completion.data.map((row) => (_jsxs(Table.Tr, { children: [_jsx(Table.Td, { children: workLabel(row.operationStatus) }), _jsx(Table.Td, { ta: "right", children: formatNumber(Number(row.quantity), 1) }), _jsx(Table.Td, { ta: "right", children: formatDuration(row.normativeSeconds) })] }, row.operationStatus))) })] }) }))] }), _jsxs(Stack, { gap: "sm", children: [_jsxs(Group, { justify: "space-between", wrap: "wrap", children: [_jsx(Group, { gap: "xs", children: _jsx(Title, { order: 4, children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u043E" }) }), _jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => setDate(dayjs(date).subtract(1, 'day').format('YYYY-MM-DD')), "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronLeft, { size: 16 }) }), _jsx(DateInput, { value: dayjs(date).toDate(), onChange: (value) => value && setDate(dayjs(value).format('YYYY-MM-DD')), valueFormat: "DD.MM.YYYY", maxDate: new Date(), w: 130 }), _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => setDate(dayjs(date).add(1, 'day').format('YYYY-MM-DD')), disabled: date >= today(), "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronRight, { size: 16 }) })] })] }), completed.isLoading ? (_jsx(Skeleton, { height: 120, radius: "lg" })) : completed.data?.length ? (_jsx(TaskList, { plans: completed.data, canTake: false })) : (_jsx(EmptyState, { icon: _jsx(IconClipboardCheck, { size: 32, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u0417\u0430 \u0446\u0435\u0439 \u0434\u0435\u043D\u044C \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u0438\u0445 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u043D\u0435\u043C\u0430\u0454" }))] })] }));
}
