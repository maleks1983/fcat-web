import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Group, Text } from '@mantine/core';
import { IconMessage2 } from '@tabler/icons-react';
/**
 * A comment on an order or a task: bold, in the text colour and with an orange mark,
 * so it is not missed among the dimmed details. lines = 0 shows it whole.
 */
export function Comment({ text, lines = 2, maw }) {
    return (_jsxs(Group, { gap: 6, wrap: "nowrap", align: "flex-start", maw: maw, children: [_jsx(IconMessage2, { size: 16, style: { flex: 'none', marginTop: 2 }, color: "var(--mantine-color-orange-6)" }), _jsx(Text, { size: "sm", fw: 700, lineClamp: lines || undefined, title: text, style: { whiteSpace: 'pre-line' }, children: text })] }));
}
