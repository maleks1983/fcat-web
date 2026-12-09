import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useState } from 'react';
import { Group, Input, NativeSelect, NumberInput } from '@mantine/core';
import { splitSeconds } from '../lib/format';
const UNITS = [
    { value: '1', label: 'сек' },
    { value: '60', label: 'хв' },
    { value: '3600', label: 'год' },
];
/** A whole number with its unit: seconds, minutes or hours. */
export function DurationInput({ value = '', onChange, label, error, size = 'sm', disabled, withAsterisk, autoFocus, className, onKeyDown, onBlur, }) {
    const id = useId();
    const [unit, setUnit] = useState(() => splitSeconds(value === '' ? 0 : value).unit);
    const amount = value === '' ? '' : value / unit;
    const leave = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
            onBlur?.();
    };
    return (_jsx(Input.Wrapper, { id: id, label: label, error: error, size: size, withAsterisk: withAsterisk, children: _jsxs(Group, { gap: 4, wrap: "nowrap", onBlur: leave, onKeyDown: onKeyDown, children: [_jsx(NumberInput, { id: id, size: size, min: 0, allowDecimal: false, allowNegative: false, hideControls: true, value: amount, onChange: (next) => onChange(next === '' ? '' : Number(next) * unit), error: Boolean(error), disabled: disabled, autoFocus: autoFocus, className: className, style: { flex: 1, minWidth: 50 } }), _jsx(NativeSelect, { size: size, w: 76, style: { flex: 'none' }, data: UNITS, value: String(unit), disabled: disabled, "aria-label": "\u041E\u0434\u0438\u043D\u0438\u0446\u044F \u0447\u0430\u0441\u0443", onChange: (event) => {
                        // The number stays as typed: "5 сек" becomes "5 хв".
                        const next = Number(event.currentTarget.value);
                        setUnit(next);
                        if (amount !== '')
                            onChange(amount * next);
                    } })] }) }));
}
