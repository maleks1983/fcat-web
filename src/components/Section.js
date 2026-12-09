import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Badge, Card, Center, Group, Stack, Text, Title } from '@mantine/core';
export function Section({ title, count, children }) {
    return (_jsxs(Stack, { gap: "sm", children: [_jsxs(Group, { gap: "xs", children: [_jsx(Title, { order: 4, children: title }), count !== undefined && (_jsx(Badge, { variant: "light", color: "gray", circle: count < 10, children: count }))] }), children] }));
}
export function EmptyState({ icon, text }) {
    return (_jsx(Card, { withBorder: true, radius: "lg", padding: "xl", children: _jsx(Center, { children: _jsxs(Stack, { align: "center", gap: 6, children: [icon, _jsx(Text, { c: "dimmed", size: "sm", ta: "center", children: text })] }) }) }));
}
