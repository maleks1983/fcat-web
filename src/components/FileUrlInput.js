import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ActionIcon, Anchor, FileButton, Group, Input, Text, Tooltip } from '@mantine/core';
import { IconPaperclip, IconUpload, IconX } from '@tabler/icons-react';
import { notifyError } from '../lib/notify';
/** A field holding the URL of an uploaded file: upload, open, or clear. */
export function FileUrlInput({ label, value, onChange, upload, accept }) {
    const [busy, setBusy] = useState(false);
    const pick = async (file) => {
        if (!file)
            return;
        setBusy(true);
        try {
            const result = await upload(file);
            onChange(result.url);
        }
        catch (error) {
            notifyError(error, 'Не вдалося завантажити файл');
        }
        finally {
            setBusy(false);
        }
    };
    const name = value ? decodeURIComponent(value.split('/').pop() ?? value) : null;
    return (_jsx(Input.Wrapper, { label: label, children: _jsxs(Group, { gap: "xs", wrap: "nowrap", px: "sm", py: 6, style: {
                border: '1px solid var(--mantine-color-default-border)',
                borderRadius: 'var(--mantine-radius-md)',
                minHeight: 36,
            }, children: [_jsx(IconPaperclip, { size: 16, color: "var(--mantine-color-dimmed)", style: { flex: 'none' } }), name ? (_jsx(Anchor, { href: value, target: "_blank", size: "sm", style: { flex: 1, minWidth: 0 }, truncate: true, children: name })) : (_jsx(Text, { size: "sm", c: "dimmed", style: { flex: 1 }, children: "\u0424\u0430\u0439\u043B \u043D\u0435 \u0432\u0438\u0431\u0440\u0430\u043D\u043E" })), _jsx(FileButton, { onChange: (file) => void pick(file), accept: accept, children: (props) => (_jsx(Tooltip, { label: "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 \u0444\u0430\u0439\u043B", children: _jsx(ActionIcon, { ...props, variant: "light", loading: busy, "aria-label": "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438", children: _jsx(IconUpload, { size: 16 }) }) })) }), value && (_jsx(Tooltip, { label: "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438", children: _jsx(ActionIcon, { variant: "subtle", color: "gray", onClick: () => onChange(null), "aria-label": "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438", children: _jsx(IconX, { size: 16 }) }) }))] }) }));
}
