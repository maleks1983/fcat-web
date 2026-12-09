import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconClockPlay, IconClockStop } from '@tabler/icons-react';
import { keys, shiftsApi } from '../api/endpoints';
import { confirmAction } from '../lib/notify';
import { formatTime, parseDate } from '../lib/format';
import { useAction } from '../lib/mutations';
function useNow(intervalMs) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
        return () => window.clearInterval(timer);
    }, [intervalMs]);
    return now;
}
function clock(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
/** The worker's own shift: a live timer and one big button to start or finish it. */
export function ShiftCard() {
    const shift = useQuery({ queryKey: keys.shifts('my-active'), queryFn: shiftsApi.myActive });
    const now = useNow(1000);
    const start = useAction(() => shiftsApi.startMy(), { invalidate: [['shifts']], success: 'Зміну розпочато' });
    const finish = useAction(() => shiftsApi.completeMy(), {
        invalidate: [['shifts'], ['journal']],
        success: 'Зміну завершено',
    });
    if (shift.isLoading)
        return _jsx(Skeleton, { height: 96, radius: "lg" });
    const active = shift.data;
    const elapsed = active?.startedAt ? (now - (parseDate(active.startedAt)?.valueOf() ?? now)) / 1000 : 0;
    return (_jsx(Card, { withBorder: true, radius: "lg", padding: "md", children: _jsxs(Group, { justify: "space-between", wrap: "nowrap", children: [_jsxs(Group, { gap: "md", wrap: "nowrap", children: [_jsx(ThemeIcon, { size: 48, radius: "md", variant: "light", color: active ? 'teal' : 'gray', children: active ? _jsx(IconClockPlay, { size: 26 }) : _jsx(IconClockStop, { size: 26 }) }), _jsxs(Stack, { gap: 0, children: [_jsx(Text, { size: "xs", c: "dimmed", tt: "uppercase", fw: 600, children: "\u0420\u043E\u0431\u043E\u0447\u0430 \u0437\u043C\u0456\u043D\u0430" }), active ? (_jsxs(_Fragment, { children: [_jsx(Text, { fz: 26, fw: 800, ff: "monospace", lh: 1.2, children: clock(elapsed) }), _jsxs(Text, { size: "xs", c: "dimmed", children: ["\u0437 ", formatTime(active.startedAt)] })] })) : (_jsx(Text, { fw: 600, children: "\u041D\u0435 \u0440\u043E\u0437\u043F\u043E\u0447\u0430\u0442\u0430" }))] })] }), active ? (_jsx(Button, { color: "red", variant: "light", size: "md", loading: finish.pending, onClick: async () => {
                        const ok = await confirmAction({
                            title: 'Завершити зміну?',
                            message: `Відпрацьовано ${clock(elapsed)}.`,
                            confirmLabel: 'Завершити',
                        });
                        if (ok)
                            finish.run(undefined).catch(() => undefined);
                    }, children: "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438" })) : (_jsx(Button, { color: "teal", size: "md", loading: start.pending, onClick: () => start.run(undefined).catch(() => undefined), children: "\u041F\u043E\u0447\u0430\u0442\u0438" }))] }) }));
}
