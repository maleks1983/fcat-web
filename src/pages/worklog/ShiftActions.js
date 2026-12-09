import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ActionIcon, Button, Group, Modal, NumberInput, ScrollArea, Stack, Text, Tooltip, } from "@mantine/core";
import { IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import { keys, operationsApi, shiftsApi } from "../../api/endpoints";
import { formatDuration, formatTime, parseDate } from "../../lib/format";
import { useAction } from "../../lib/mutations";
const INVALIDATE = [["shifts"], ["journal"]];
/** Opens a shift for a worker right now (for someone who forgot to press "start"). */
export function StartShiftButton({ userId, name, }) {
    const start = useAction(shiftsApi.start, {
        invalidate: INVALIDATE,
        success: `Зміну відкрито: ${name}`,
    });
    return (_jsx(Tooltip, { label: "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443 \u0437\u0430\u0440\u0430\u0437", children: _jsx(ActionIcon, { variant: "light", color: "teal", loading: start.pending, onClick: () => void start.run(userId).catch(() => undefined), "aria-label": "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443 \u0437\u0430\u0440\u0430\u0437", children: _jsx(IconPlayerPlay, { size: 16 }) }) }));
}
/** Closes a worker's open shift now; the work done in it may be entered on the way. */
export function CloseShiftButton({ shift, name, }) {
    const [open, setOpen] = useState(false);
    return (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443", children: _jsx(ActionIcon, { variant: "light", color: "red", onClick: () => setOpen(true), "aria-label": "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443", children: _jsx(IconPlayerStop, { size: 16 }) }) }), open && (_jsx(CloseShiftModal, { shift: shift, name: name, onClose: () => setOpen(false) }))] }));
}
function CloseShiftModal({ shift, name, onClose, }) {
    const operations = useQuery({
        queryKey: [...keys.operations, "active"],
        queryFn: () => operationsApi.list(true),
    });
    const [quantities, setQuantities] = useState(() => Object.fromEntries((shift.operations ?? [])
        .filter((op) => op.operationId != null)
        .map((op) => [op.operationId, op.quantity ?? 0])));
    const complete = useAction(() => shiftsApi.complete(shift.id, Object.entries(quantities)
        .filter(([, quantity]) => quantity > 0)
        .map(([operationId, quantity]) => ({
        operationId: Number(operationId),
        quantity,
    }))), { invalidate: INVALIDATE, success: `Зміну закрито: ${name}` });
    // The modal mounts when it is opened, so this is the moment of opening.
    const [openedAt] = useState(() => Date.now());
    const elapsed = shift.startedAt
        ? Math.max(0, (openedAt - (parseDate(shift.startedAt)?.valueOf() ?? openedAt)) / 1000)
        : null;
    return (_jsx(Modal, { opened: true, onClose: onClose, title: `Закрити зміну — ${name}`, centered: true, children: _jsxs(Stack, { gap: "sm", children: [_jsxs(Text, { size: "sm", c: "dimmed", children: ["\u041F\u043E\u0447\u0430\u043B\u0430\u0441\u044C \u043E ", formatTime(shift.startedAt), elapsed != null && ` · триває ${formatDuration(elapsed)}`, ". \u0417\u043C\u0456\u043D\u0430 \u0437\u0430\u043A\u0456\u043D\u0447\u0438\u0442\u044C\u0441\u044F \u0437\u0430\u0440\u0430\u0437."] }), _jsx(Text, { size: "sm", fw: 600, children: "\u0412\u0438\u043A\u043E\u043D\u0430\u043D\u0456 \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0457 (\u043D\u0435\u043E\u0431\u043E\u0432\u2019\u044F\u0437\u043A\u043E\u0432\u043E)" }), _jsx(ScrollArea.Autosize, { mah: 320, type: "auto", children: _jsx(Stack, { gap: 6, children: (operations.data ?? []).map((operation) => (_jsxs(Group, { justify: "space-between", wrap: "nowrap", gap: "sm", children: [_jsx(Text, { size: "sm", children: operation.name }), _jsx(NumberInput, { w: 110, min: 0, allowDecimal: false, value: quantities[operation.id] ?? "", placeholder: "0", onChange: (value) => setQuantities((current) => ({
                                        ...current,
                                        [operation.id]: Number(value) || 0,
                                    })) })] }, operation.id))) }) }), _jsxs(Group, { justify: "flex-end", mt: "xs", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { color: "red", leftSection: _jsx(IconPlayerStop, { size: 16 }), loading: complete.pending, onClick: async () => {
                                try {
                                    await complete.run(undefined);
                                    onClose();
                                }
                                catch {
                                    /* shown */
                                }
                            }, children: "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443" })] })] }) }));
}
