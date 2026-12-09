import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ActionIcon, Button, Card, Collapse, Grid, Group, Paper, ScrollArea, Skeleton, Stack, Text, Title, Tooltip, } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp, } from "@tabler/icons-react";
import dayjs from "dayjs";
import { keys, plansApi } from "../../api/endpoints";
import { WorkBadge } from "../../components/common";
import { toIsoDate, today } from "../../lib/format";
const amount = (plan) => plan.actualQuantity ?? plan.quantity ?? 0;
/**
 * What was finished on a day, whatever day it was planned for: how much was assembled for
 * each parcel and how much each worker did, by operation.
 */
export function DaySummary() {
    const [date, setDate] = useState(today());
    const [opened, setOpened] = useState(false);
    const plans = useQuery({
        queryKey: keys.plans("completed", date),
        queryFn: () => plansApi.list({ completedOn: date }),
    });
    const { parcels, workers, assembled } = useMemo(() => {
        const byParcel = new Map();
        const byWorker = new Map();
        for (const plan of plans.data ?? []) {
            if (plan.status === "AWAITING_ASSEMBLY" && plan.trackingNumberIn) {
                const key = String(plan.trackingNumberIn);
                const parcel = byParcel.get(key) ?? {
                    quantity: 0,
                    product: plan.productName,
                };
                parcel.quantity += amount(plan);
                byParcel.set(key, parcel);
            }
            const name = plan.startedBy || "Не вказано";
            const worker = byWorker.get(name) ?? { total: 0, work: new Map() };
            worker.total += amount(plan);
            worker.work.set(plan.status ?? "", (worker.work.get(plan.status ?? "") ?? 0) + amount(plan));
            byWorker.set(name, worker);
        }
        return {
            parcels: [...byParcel.entries()].sort((a, b) => b[1].quantity - a[1].quantity),
            workers: [...byWorker.entries()].sort((a, b) => a[0].localeCompare(b[0], "uk")),
            assembled: [...byParcel.values()].reduce((sum, parcel) => sum + parcel.quantity, 0),
        };
    }, [plans.data]);
    const shift = (days) => setDate(dayjs(date).add(days, "day").format("YYYY-MM-DD"));
    const count = plans.data?.length ?? 0;
    return (_jsxs(Card, { withBorder: true, radius: "lg", padding: "sm", px: "md", mb: "md", children: [_jsxs(Group, { justify: "space-between", wrap: "wrap", gap: "sm", children: [_jsxs(Group, { gap: "xl", wrap: "wrap", children: [_jsx(Tooltip, { label: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0456 \u0437\u0430 \u0434\u0435\u043D\u044C \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F, \u043D\u0435\u0437\u0430\u043B\u0435\u0436\u043D\u043E \u0432\u0456\u0434 \u0434\u0430\u0442\u0438 \u043F\u043B\u0430\u043D\u0443", children: _jsx(Title, { order: 5, children: "\u041F\u0456\u0434\u0441\u0443\u043C\u043E\u043A \u0434\u043D\u044F" }) }), !plans.isLoading && (_jsxs(_Fragment, { children: [_jsx(Figure, { label: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E", value: count }), _jsx(Figure, { label: "\u0417\u0456\u0431\u0440\u0430\u043D\u043E \u043F\u043B\u0430\u0442", value: assembled }), _jsx(Figure, { label: "\u041F\u043E\u0441\u0438\u043B\u043E\u043A", value: parcels.length }), _jsx(Figure, { label: "\u041F\u0440\u0430\u0446\u044E\u0432\u0430\u043B\u043E", value: workers.length })] })), count > 0 && (_jsx(Button, { variant: "subtle", size: "compact-sm", rightSection: opened ? (_jsx(IconChevronUp, { size: 14 })) : (_jsx(IconChevronDown, { size: 14 })), onClick: () => setOpened((value) => !value), children: "\u0414\u0435\u0442\u0430\u043B\u0456" }))] }), _jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(Tooltip, { label: "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => shift(-1), "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronLeft, { size: 16 }) }) }), _jsx(DateInput, { value: dayjs(date).toDate(), onChange: (value) => value && setDate(toIsoDate(value)), valueFormat: "DD.MM.YYYY", w: 130 }), _jsx(Tooltip, { label: "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => shift(1), disabled: date >= today(), "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0434\u0435\u043D\u044C", children: _jsx(IconChevronRight, { size: 16 }) }) })] })] }), plans.isLoading ? (_jsx(Skeleton, { height: 36, radius: "md", mt: "xs" })) : (_jsx(Collapse, { in: opened && count > 0, children: _jsx(Stack, { gap: "md", mt: "md", children: _jsxs(Grid, { gutter: "md", children: [_jsxs(Grid.Col, { span: { base: 12, md: 5 }, children: [_jsx(Text, { size: "sm", fw: 600, mb: 6, children: "\u0417\u0456\u0431\u0440\u0430\u043D\u043E \u0437\u0430 \u043F\u043E\u0441\u0438\u043B\u043A\u0430\u043C\u0438" }), parcels.length === 0 ? (_jsx(Text, { size: "sm", c: "dimmed", children: "\u0421\u043A\u043B\u0430\u0434\u0430\u043D\u043D\u044F \u0437\u0430 \u0446\u0435\u0439 \u0434\u0435\u043D\u044C \u043D\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0443\u0432\u0430\u043B\u043E\u0441\u044C" })) : (_jsx(ScrollArea.Autosize, { mah: 260, type: "auto", children: _jsx(Stack, { gap: 4, children: parcels.map(([ttn, parcel]) => (_jsx(Paper, { withBorder: true, radius: "md", px: "sm", py: 6, children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", children: [_jsxs(Stack, { gap: 0, miw: 0, children: [_jsxs(Text, { size: "sm", fw: 600, ff: "monospace", children: ["\u2116", ttn] }), _jsx(Text, { size: "xs", c: "dimmed", truncate: true, children: parcel.product ?? "Продукт не вказано" })] }), _jsxs(Text, { fw: 700, children: [parcel.quantity, " \u0448\u0442"] })] }) }, ttn))) }) }))] }), _jsxs(Grid.Col, { span: { base: 12, md: 7 }, children: [_jsx(Text, { size: "sm", fw: 600, mb: 6, children: "\u041F\u0440\u0430\u0446\u0456\u0432\u043D\u0438\u043A\u0438" }), _jsx(ScrollArea.Autosize, { mah: 260, type: "auto", children: _jsx(Stack, { gap: 4, children: workers.map(([name, worker]) => (_jsx(Paper, { withBorder: true, radius: "md", px: "sm", py: 6, children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", gap: "sm", children: [_jsxs(Stack, { gap: 4, miw: 0, children: [_jsx(Text, { size: "sm", fw: 600, truncate: true, children: name }), _jsx(Group, { gap: 4, children: [...worker.work.entries()].map(([status, quantity]) => (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(WorkBadge, { status: status }), _jsx(Text, { size: "xs", c: "dimmed", children: quantity })] }, status))) })] }), _jsxs(Text, { fw: 700, style: { whiteSpace: "nowrap" }, children: [worker.total, " \u0448\u0442"] })] }) }, name))) }) })] })] }) }) }))] }));
}
function Figure({ label, value }) {
    return (_jsxs(Group, { gap: 6, wrap: "nowrap", align: "baseline", children: [_jsx(Text, { size: "lg", fw: 700, children: value }), _jsx(Text, { size: "sm", c: "dimmed", children: label })] }));
}
