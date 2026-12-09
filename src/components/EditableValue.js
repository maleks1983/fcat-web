import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { ActionIcon, Box, Group, Loader, MultiSelect, NumberInput, Select, Switch, Textarea, TextInput, Tooltip, UnstyledButton, } from '@mantine/core';
import { DateInput, DateTimePicker } from '@mantine/dates';
import { IconCheck, IconPencil, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { toDateValue } from '../lib/format';
import { DurationInput } from './DurationInput';
import classes from './EditableValue.module.css';
/**
 * A value that turns into an input when clicked. Text and numbers save on Enter or when focus
 * leaves; switches, lists and dates save at once. Escape cancels.
 */
export function EditableValue({ value, display, editor, onSave, disabled }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);
    const commit = async (next) => {
        if (savingRef.current)
            return;
        if (isSame(next, value)) {
            setEditing(false);
            return;
        }
        savingRef.current = true;
        setSaving(true);
        try {
            await onSave(next);
            setEditing(false);
        }
        catch {
            // The caller (useAction) has already shown the error; go back to the saved value.
            setDraft(value);
        }
        finally {
            savingRef.current = false;
            setSaving(false);
        }
    };
    const cancel = () => {
        setDraft(value);
        setEditing(false);
    };
    // A switch is its own editor: no separate edit mode.
    if (editor.type === 'boolean') {
        return (_jsxs(Group, { gap: 6, wrap: "nowrap", onClick: (event) => event.stopPropagation(), children: [_jsx(Switch, { checked: Boolean(value), disabled: disabled || saving, onChange: (event) => void commit(event.currentTarget.checked), "aria-label": "\u041F\u0435\u0440\u0435\u043C\u043A\u043D\u0443\u0442\u0438" }), saving && _jsx(Loader, { size: 14 })] }));
    }
    if (!editing || disabled) {
        return (_jsxs(UnstyledButton, { className: classes.display, "data-disabled": disabled || undefined, onClick: (event) => {
                event.stopPropagation();
                if (disabled)
                    return;
                // The draft starts from the current value each time editing opens.
                setDraft(value);
                setEditing(true);
            }, title: disabled ? undefined : 'Натисніть, щоб змінити', children: [_jsx(Box, { component: "span", className: classes.value, children: display }), !disabled && _jsx(IconPencil, { size: 14, className: classes.pencil })] }));
    }
    const onKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            cancel();
        }
        else if (event.key === 'Enter' && editor.type !== 'textarea') {
            event.preventDefault();
            void commit(draft);
        }
        else if (event.key === 'Enter' && editor.type === 'textarea' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            void commit(draft);
        }
    };
    const common = {
        size: 'xs',
        autoFocus: true,
        disabled: saving,
        onKeyDown,
        className: classes.input,
    };
    let input;
    switch (editor.type) {
        case 'text':
            input = (_jsx(TextInput, { ...common, value: String(draft ?? ''), placeholder: editor.placeholder, onChange: (event) => setDraft(event.currentTarget.value), onBlur: () => void commit(draft) }));
            break;
        case 'textarea':
            input = (_jsx(Textarea, { ...common, autosize: true, minRows: 2, value: String(draft ?? ''), onChange: (event) => setDraft(event.currentTarget.value), onBlur: () => void commit(draft) }));
            break;
        case 'number':
            input = (_jsx(NumberInput, { ...common, value: draft === null || draft === undefined ? '' : Number(draft), min: editor.min, max: editor.max, step: editor.step, decimalScale: editor.decimalScale, onChange: (next) => setDraft(next === '' ? null : Number(next)), onBlur: () => void commit(draft) }));
            break;
        case 'duration':
            input = (_jsx(DurationInput, { ...common, value: draft === null || draft === undefined ? '' : Number(draft), onChange: (next) => setDraft(next === '' ? null : next), onBlur: () => void commit(draft) }));
            break;
        case 'select':
            input = (_jsx(Select, { ...common, data: editor.options, value: draft === null || draft === undefined ? null : String(draft), clearable: editor.clearable, searchable: true, dropdownOpened: true, comboboxProps: { withinPortal: true }, onChange: (next) => void commit(next), onBlur: cancel }));
            break;
        case 'multiselect':
            input = (_jsx(MultiSelect, { ...common, data: editor.options, value: draft ?? [], searchable: true, comboboxProps: { withinPortal: true }, onChange: (next) => setDraft(next), onBlur: () => void commit(draft) }));
            break;
        case 'date':
            input = (_jsx(DateInput, { ...common, valueFormat: "DD.MM.YYYY", value: toDateValue(draft), clearable: editor.clearable ?? true, popoverProps: { withinPortal: true }, onChange: (next) => void commit(next ? dayjs(next).format('YYYY-MM-DD') : null), onBlur: cancel }));
            break;
        case 'datetime':
            input = (_jsx(DateTimePicker, { ...common, valueFormat: "DD.MM.YYYY HH:mm", withSeconds: false, value: toDateValue(draft), clearable: editor.clearable, popoverProps: { withinPortal: true }, onChange: (next) => setDraft(next ? dayjs(next).format('YYYY-MM-DDTHH:mm:ss') : null) }));
            break;
    }
    return (_jsxs(Group, { gap: 4, wrap: "nowrap", onClick: (event) => event.stopPropagation(), children: [_jsx(Box, { style: { flex: 1, minWidth: 90 }, children: input }), saving ? (_jsx(Loader, { size: 14 })) : ((editor.type === 'text' || editor.type === 'textarea' || editor.type === 'number' ||
                editor.type === 'duration' || editor.type === 'multiselect' || editor.type === 'datetime') && (_jsxs(_Fragment, { children: [_jsx(Tooltip, { label: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 (Enter)", children: _jsx(ActionIcon, { size: "sm", variant: "light", color: "teal", onMouseDown: (event) => event.preventDefault(), onClick: () => void commit(draft), "aria-label": "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438", children: _jsx(IconCheck, { size: 14 }) }) }), _jsx(Tooltip, { label: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 (Esc)", children: _jsx(ActionIcon, { size: "sm", variant: "subtle", color: "gray", onMouseDown: (event) => event.preventDefault(), onClick: cancel, "aria-label": "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438", children: _jsx(IconX, { size: 14 }) }) })] })))] }));
}
function isSame(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
    }
    const norm = (v) => {
        if (v === '' || v === undefined)
            return null;
        if (typeof v === 'string' && /^d{4}-d{2}-d{2}Td{2}:d{2}/.test(v))
            return v.slice(0, 16);
        return v;
    };
    return String(norm(a)) === String(norm(b));
}
