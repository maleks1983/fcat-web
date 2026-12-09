import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ActionIcon, Anchor, Badge, Button, Card, Group, Select, SegmentedControl, SimpleGrid, Skeleton, Stack, Table, Text, Title, Tooltip, } from "@mantine/core";
import { DateInput, MonthPickerInput } from "@mantine/dates";
import { IconChevronLeft, IconChevronRight, IconClock, IconLock, IconRefresh, IconPlus, IconUserCircle, IconUsers, } from "@tabler/icons-react";
import dayjs from "dayjs";
import { journalApi, keys, shiftsApi, usersApi } from "../api/endpoints";
import { WORKER_ROLES } from "../auth/auth";
import { DataTable } from "../components/DataTable";
import { PageHeader, RowActions } from "../components/common";
import { EmptyState } from "../components/Section";
import { formatDateTime, formatDuration, formatNumber, formatTime, personName, today, } from "../lib/format";
import { useAction, useDelete } from "../lib/mutations";
import { ShiftForm } from "./admin/ShiftsSection";
import { CloseShiftButton, StartShiftButton } from "./worklog/ShiftActions";
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** Work log: the hours actually worked (shifts) and the work done measured by the norms. */
export default function WorkLogPage() {
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") === "normative" ? "normative" : "actual";
    const worker = params.get("worker");
    const show = (next, nextWorker = worker) => {
        const search = new URLSearchParams();
        if (next === "normative")
            search.set("tab", next);
        if (nextWorker)
            search.set("worker", nextWorker);
        setParams(search, { replace: true });
    };
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: "\u0416\u0443\u0440\u043D\u0430\u043B \u0440\u043E\u0431\u043E\u0442\u0438", description: "\u0412\u0456\u0434\u043F\u0440\u0430\u0446\u044C\u043E\u0432\u0430\u043D\u0438\u0439 \u0447\u0430\u0441 \u0456 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u0437\u0430 \u043D\u043E\u0440\u043C\u0430\u0442\u0438\u0432\u043E\u043C" }), _jsx(SegmentedControl, { value: tab, onChange: (value) => show(value), data: [
                    { value: "actual", label: "Фактично" },
                    { value: "normative", label: "Норматив" },
                ], style: { alignSelf: "flex-start" } }), tab === "actual" ? (_jsx(ActualTab, { onWorker: (name) => show("normative", name) })) : (_jsx(NormativeTab, { worker: worker, onWorker: (name) => show("normative", name) }))] }));
}
function shiftState(shift) {
    if (!shift)
        return (_jsx(Text, { c: "dimmed", size: "sm", children: "\u041D\u0435 \u0440\u043E\u0437\u043F\u043E\u0447\u0430\u0442\u043E" }));
    return shift.status === "IN_PROGRESS" ? (_jsx(Badge, { color: "slate", tt: "none", children: "\u0417\u043C\u0456\u043D\u0430 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0430" })) : (_jsx(Badge, { color: "green", variant: "light", tt: "none", children: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430" }));
}
function DayPicker({ value, onChange, }) {
    return (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => onChange(dayjs(value).subtract(1, "day").format("YYYY-MM-DD")), "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronLeft, { size: 16 }) }), _jsx(DateInput, { value: dayjs(value).toDate(), onChange: (date) => date && onChange(dayjs(date).format("YYYY-MM-DD")), valueFormat: "DD.MM.YYYY", w: 130 }), _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => onChange(dayjs(value).add(1, "day").format("YYYY-MM-DD")), "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronRight, { size: 16 }) })] }));
}
function ActualTab({ onWorker }) {
    const [day, setDay] = useState(today());
    const [filter, setFilter] = useState("all");
    const [editing, setEditing] = useState(null);
    const users = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
    const shifts = useQuery({
        queryKey: keys.shifts("all"),
        queryFn: shiftsApi.list,
    });
    const remove = useDelete(shiftsApi.remove, {
        invalidate: [["shifts"], ["journal"]],
        what: "запис журналу",
    });
    const rows = useMemo(() => {
        const byUser = new Map();
        for (const shift of shifts.data ?? []) {
            if (shift.workDate === day && !byUser.has(shift.userId))
                byUser.set(shift.userId, shift);
        }
        return ((users.data ?? [])
            // Active workers, and anyone who has a shift that day (also someone deactivated since).
            .filter((user) => byUser.has(user.id) ||
            (user.active !== false &&
                user.roles.some((role) => WORKER_ROLES.includes(role))))
            .map((user) => ({
            user,
            name: personName(user.lastName, user.firstName, user.secondName) ||
                user.phone,
            shift: byUser.get(user.id) ?? null,
        }))
            .sort((a, b) => a.name.localeCompare(b.name, "uk")));
    }, [users.data, shifts.data, day]);
    const workerLink = (row) => (_jsx(Anchor, { component: "button", type: "button", fw: 600, size: "sm", onClick: () => onWorker(row.name), children: row.name }));
    const withShift = rows.filter((row) => row.shift).length;
    const shown = rows.filter((row) => filter === "all" || (filter === "with") === Boolean(row.shift));
    const columns = [
        {
            key: "name",
            label: "Працівник",
            render: (row) => workerLink(row),
            hideOnMobile: true,
        },
        {
            key: "start",
            label: "Початок",
            value: (row) => row.shift?.startedAt ?? "",
            render: (row) => formatTime(row.shift?.startedAt),
            searchable: false,
        },
        {
            key: "finish",
            label: "Кінець",
            value: (row) => row.shift?.finishedAt ?? "",
            render: (row) => formatTime(row.shift?.finishedAt),
            searchable: false,
        },
        {
            key: "duration",
            label: "Тривалість",
            value: (row) => row.shift?.actualSeconds ?? -1,
            render: (row) => row.shift?.actualSeconds != null
                ? formatDuration(row.shift.actualSeconds)
                : "—",
            align: "right",
            searchable: false,
        },
        {
            key: "status",
            label: "Статус",
            value: (row) => (row.shift ? row.shift.status : ""),
            render: (row) => shiftState(row.shift),
            searchable: false,
        },
    ];
    return (_jsxs(Stack, { gap: "sm", children: [_jsxs(Group, { justify: "space-between", wrap: "wrap", gap: "sm", children: [_jsx(DayPicker, { value: day, onChange: setDay }), _jsx(SegmentedControl, { value: filter, onChange: (value) => setFilter(value), data: [
                            { value: "all", label: `Усі ${rows.length}` },
                            { value: "with", label: `Працювали ${withShift}` },
                            { value: "without", label: `Без зміни ${rows.length - withShift}` },
                        ] })] }), _jsx(DataTable, { rows: users.data && shifts.data ? shown : undefined, loading: users.isLoading || shifts.isLoading, error: users.error ?? shifts.error, columns: columns, rowKey: (row) => row.user.id, cardTitle: workerLink, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u0437\u0430 \u043F\u0440\u0456\u0437\u0432\u0438\u0449\u0435\u043C", emptyText: "\u041D\u0456\u043A\u043E\u0433\u043E \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E", pageSize: 50, rowActions: (row) => row.shift ? (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [row.shift.status === "IN_PROGRESS" && (_jsx(CloseShiftButton, { shift: row.shift, name: row.name })), _jsx(RowActions, { onEdit: () => setEditing({ shift: row.shift }), onDelete: () => remove(row.shift.id, row.name) })] })) : (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [day === today() && (_jsx(StartShiftButton, { userId: row.user.id, name: row.name })), _jsx(Tooltip, { label: "\u0414\u043E\u0434\u0430\u0442\u0438 \u0447\u0430\u0441 \u0440\u043E\u0431\u043E\u0442\u0438", children: _jsx(ActionIcon, { variant: "light", onClick: () => setEditing({
                                    shift: null,
                                    preset: { userId: row.user.id, workDate: day },
                                }), "aria-label": "\u0414\u043E\u0434\u0430\u0442\u0438 \u0447\u0430\u0441 \u0440\u043E\u0431\u043E\u0442\u0438", children: _jsx(IconPlus, { size: 16 }) }) })] })) }), editing && (_jsx(ShiftForm, { shift: editing.shift, preset: editing.preset, onClose: () => setEditing(null) }))] }));
}
/* ─────────────────────────── Норматив ─────────────────────────── */
function NormativeTab({ worker, onWorker, }) {
    const [day, setDay] = useState(today());
    const [month, setMonth] = useState(dayjs().format("YYYY-MM"));
    const monthStart = dayjs(`${month}-01`);
    const monthFrom = monthStart.format("YYYY-MM-DD");
    const monthTo = monthStart.endOf("month").format("YYYY-MM-DD");
    const daily = useQuery({
        queryKey: keys.journal("all", day, day),
        queryFn: () => journalApi.completion(day, day),
    });
    const monthly = useQuery({
        queryKey: keys.journal("all", monthFrom, monthTo),
        queryFn: () => journalApi.completion(monthFrom, monthTo),
    });
    const shifts = useQuery({
        queryKey: keys.shifts("all"),
        queryFn: shiftsApi.list,
    });
    const monthInfo = useQuery({
        queryKey: keys.journal("month", month),
        queryFn: () => journalApi.month(month),
    });
    const closeMonth = useAction(() => journalApi.closeMonth(month), {
        invalidate: [["journal"]],
        success: "Місяць перераховано",
    });
    const closedAt = monthInfo.data?.closedAt ?? null;
    const isPast = month < dayjs().format("YYYY-MM");
    // Hours worked per person, for the "норма" percentage.
    const worked = (from, to) => {
        const map = new Map();
        for (const shift of shifts.data ?? []) {
            if (shift.workDate < from || shift.workDate > to || !shift.userName)
                continue;
            map.set(shift.userName, (map.get(shift.userName) ?? 0) + (shift.actualSeconds ?? 0));
        }
        return map;
    };
    const workerNames = useMemo(() => [
        ...new Set((monthly.data ?? [])
            .concat(daily.data ?? [])
            .map((row) => row.worker)),
    ].sort((a, b) => a.localeCompare(b, "uk")), [daily.data, monthly.data]);
    return (_jsxs(Stack, { gap: "lg", children: [_jsxs(Group, { gap: "md", align: "flex-end", wrap: "wrap", children: [_jsxs(Stack, { gap: 4, children: [_jsx(Text, { size: "sm", fw: 500, children: "\u0414\u0435\u043D\u044C" }), _jsx(DayPicker, { value: day, onChange: setDay })] }), _jsx(MonthPickerInput, { label: "\u041C\u0456\u0441\u044F\u0446\u044C", value: monthStart.toDate(), onChange: (value) => value && setMonth(dayjs(value).format("YYYY-MM")), valueFormat: "MMMM YYYY", w: 170, styles: { input: { textTransform: "capitalize" } } }), _jsx(Select, { label: "\u041F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A", placeholder: "\u0423\u0441\u0456 \u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0438", searchable: true, clearable: true, data: worker && !workerNames.includes(worker)
                            ? [worker, ...workerNames]
                            : workerNames, value: worker, onChange: onWorker, w: 260, leftSection: _jsx(IconUsers, { size: 16 }) })] }), worker && (_jsx(Card, { withBorder: true, padding: "md", bg: "var(--mantine-primary-color-light)", children: _jsxs(Group, { justify: "space-between", wrap: "wrap", children: [_jsxs(Group, { gap: "sm", wrap: "nowrap", children: [_jsx(IconUserCircle, { size: 32, stroke: 1.4, color: "var(--mantine-primary-color-filled)" }), _jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0430" }), _jsx(Text, { fw: 700, fz: "lg", children: worker })] })] }), _jsx(Button, { variant: "default", size: "xs", leftSection: _jsx(IconUsers, { size: 14 }), onClick: () => onWorker(null), children: "\u0423\u0441\u0456 \u043F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0438" })] }) })), _jsx(Report, { title: `За день: ${dayjs(day).format("DD.MM.YYYY")}`, rows: daily.data, loading: daily.isLoading, worker: worker, worked: worked(day, day), onWorker: onWorker }), _jsx(Report, { title: `За місяць: ${capitalize(monthStart.format("MMMM YYYY"))}`, rows: monthly.data, loading: monthly.isLoading, worker: worker, worked: closedAt
                    ? new Map((monthInfo.data?.hours ?? []).map((row) => [
                        row.worker,
                        row.workedSeconds,
                    ]))
                    : worked(monthFrom, monthTo), onWorker: onWorker, aside: isPast && monthInfo.data ? (_jsxs(Group, { gap: "xs", children: [closedAt ? (_jsx(Tooltip, { label: "\u041F\u0456\u0434\u0441\u0443\u043C\u043A\u0438 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u043E \u0439 \u0431\u0456\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u0435\u0440\u0435\u0440\u0430\u0445\u043E\u0432\u0443\u044E\u0442\u044C\u0441\u044F \u0449\u043E\u0440\u0430\u0437\u0443. \u041F\u0456\u0441\u043B\u044F \u0432\u0438\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u044C \u0437\u0430\u0434\u043D\u0456\u043C \u0447\u0438\u0441\u043B\u043E\u043C \u043D\u0430\u0442\u0438\u0441\u043D\u0456\u0442\u044C \u00AB\u041F\u0435\u0440\u0435\u0440\u0430\u0445\u0443\u0432\u0430\u0442\u0438\u00BB.", children: _jsxs(Badge, { variant: "light", color: "teal", tt: "none", leftSection: _jsx(IconLock, { size: 12 }), children: ["\u0417\u0430\u043A\u0440\u0438\u0442\u043E ", formatDateTime(closedAt)] }) })) : (_jsx(Badge, { variant: "light", color: "yellow", tt: "none", children: "\u041D\u0435 \u0437\u0430\u043A\u0440\u0438\u0442\u043E" })), _jsx(Button, { size: "xs", variant: "default", leftSection: _jsx(IconRefresh, { size: 14 }), loading: closeMonth.pending, onClick: () => closeMonth.run(undefined), children: closedAt ? "Перерахувати" : "Закрити місяць" })] })) : null })] }));
}
const WORKER_CARDS = 12;
function add(map, key, row) {
    const item = map.get(key) ?? { quantity: 0, seconds: 0 };
    item.quantity += Number(row.quantity);
    item.seconds += Number(row.normativeSeconds);
    map.set(key, item);
}
function byName(map) {
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "uk"));
}
/** One period: totals per operation, then a card per worker. */
function Report({ title, rows, loading, worker, worked, onWorker, aside, }) {
    const [showAll, setShowAll] = useState(false);
    const { operations, workers } = useMemo(() => {
        const operations = new Map();
        const workers = new Map();
        for (const row of rows ?? []) {
            if (worker && row.worker !== worker)
                continue;
            add(operations, row.operationStatus, row);
            if (!workers.has(row.worker))
                workers.set(row.worker, new Map());
            add(workers.get(row.worker), row.operationStatus, row);
        }
        return { operations, workers };
    }, [rows, worker]);
    const workerList = byName(workers);
    const visible = showAll ? workerList : workerList.slice(0, WORKER_CARDS);
    return (_jsxs(Stack, { gap: "sm", children: [_jsxs(Group, { justify: "space-between", gap: "sm", children: [_jsx(Title, { order: 4, children: title }), aside] }), loading ? (_jsx(Skeleton, { height: 140, radius: "lg" })) : operations.size === 0 ? (_jsx(EmptyState, { icon: _jsx(IconClock, { size: 28, stroke: 1.4, color: "var(--mantine-color-dimmed)" }), text: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u0438\u0445 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0439 \u043D\u0435\u043C\u0430\u0454" })) : (_jsxs(_Fragment, { children: [_jsx(SimpleGrid, { cols: { base: 2, sm: 3, lg: 5 }, children: byName(operations).map(([name, total]) => (_jsxs(Card, { withBorder: true, padding: "sm", children: [_jsx(Text, { size: "sm", c: "dimmed", lineClamp: 1, children: name }), _jsxs(Text, { fz: 22, fw: 800, c: "var(--mantine-primary-color-filled)", children: [formatNumber(total.quantity, 1), " \u0448\u0442"] }), _jsx(Text, { size: "sm", c: "dimmed", children: formatDuration(total.seconds) })] }, name))) }), _jsx(SimpleGrid, { cols: { base: 1, sm: 2, xl: 3 }, children: visible.map(([name, ops]) => {
                            const total = [...ops.values()].reduce((sum, item) => sum + item.seconds, 0);
                            const hours = worked.get(name) ?? 0;
                            const percent = hours > 0 ? Math.round((total / hours) * 100) : null;
                            return (_jsxs(Card, { withBorder: true, padding: 0, children: [_jsxs(Group, { justify: "space-between", wrap: "nowrap", px: "md", py: "xs", bg: "var(--mantine-primary-color-light)", children: [_jsx(Anchor, { component: "button", type: "button", fw: 600, size: "sm", lineClamp: 1, onClick: () => onWorker(name), style: { textAlign: "left" }, children: name }), _jsxs(Group, { gap: 4, wrap: "nowrap", children: [percent !== null && (_jsx(Tooltip, { label: `Відпрацьовано ${formatDuration(hours)}`, children: _jsxs(Badge, { color: percent >= 100 ? "green" : "orange", variant: "light", children: [percent, "%"] }) })), _jsx(Badge, { leftSection: _jsx(IconClock, { size: 12 }), tt: "none", children: formatDuration(total) })] })] }), _jsxs(Table, { verticalSpacing: 6, horizontalSpacing: "md", className: "fit-table", children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [_jsx(Table.Th, { fw: 500, c: "dimmed", fz: "xs", children: "\u041E\u043F\u0435\u0440\u0430\u0446\u0456\u044F" }), _jsx(Table.Th, { fw: 500, c: "dimmed", fz: "xs", ta: "right", children: "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C" }), _jsx(Table.Th, { fw: 500, c: "dimmed", fz: "xs", ta: "right", children: "\u0427\u0430\u0441" })] }) }), _jsx(Table.Tbody, { children: byName(ops).map(([operation, item]) => (_jsxs(Table.Tr, { children: [_jsx(Table.Td, { fz: "sm", children: operation }), _jsxs(Table.Td, { fz: "sm", ta: "right", fw: 700, style: { whiteSpace: "nowrap" }, children: [formatNumber(item.quantity, 1), " \u0448\u0442"] }), _jsx(Table.Td, { fz: "sm", ta: "right", style: { whiteSpace: "nowrap" }, children: formatDuration(item.seconds) })] }, operation))) })] })] }, name));
                        }) }), workerList.length > WORKER_CARDS && (_jsx(Button, { variant: "subtle", onClick: () => setShowAll(!showAll), style: { alignSelf: "center" }, children: showAll
                            ? "Згорнути"
                            : `Показати всіх працівників (${workerList.length})` }))] }))] }));
}
