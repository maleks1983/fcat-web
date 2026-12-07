import { useId, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactNode } from 'react';
import { Group, Input, NativeSelect, NumberInput } from '@mantine/core';
import { splitSeconds } from '../lib/format';

const UNITS = [
  { value: '1', label: 'сек' },
  { value: '60', label: 'хв' },
  { value: '3600', label: 'год' },
];

interface Props {
  /** Always in seconds; the unit only changes how it is typed. */
  value?: number | '';
  onChange: (seconds: number | '') => void;
  label?: ReactNode;
  error?: ReactNode;
  size?: 'xs' | 'sm';
  disabled?: boolean;
  withAsterisk?: boolean;
  autoFocus?: boolean;
  className?: string;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** Focus has left both the number and the unit. */
  onBlur?: () => void;
}

/** A whole number with its unit: seconds, minutes or hours. */
export function DurationInput({
  value = '',
  onChange,
  label,
  error,
  size = 'sm',
  disabled,
  withAsterisk,
  autoFocus,
  className,
  onKeyDown,
  onBlur,
}: Props) {
  const id = useId();
  const [unit, setUnit] = useState(() => splitSeconds(value === '' ? 0 : value).unit);
  const amount = value === '' ? '' : value / unit;

  const leave = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
  };

  return (
    <Input.Wrapper id={id} label={label} error={error} size={size} withAsterisk={withAsterisk}>
      <Group gap={4} wrap="nowrap" onBlur={leave} onKeyDown={onKeyDown}>
        <NumberInput
          id={id}
          size={size}
          min={0}
          allowDecimal={false}
          allowNegative={false}
          hideControls
          value={amount}
          onChange={(next) => onChange(next === '' ? '' : Number(next) * unit)}
          error={Boolean(error)}
          disabled={disabled}
          autoFocus={autoFocus}
          className={className}
          style={{ flex: 1, minWidth: 50 }}
        />
        <NativeSelect
          size={size}
          w={76}
          style={{ flex: 'none' }}
          data={UNITS}
          value={String(unit)}
          disabled={disabled}
          aria-label="Одиниця часу"
          onChange={(event) => {
            // The number stays as typed: "5 сек" becomes "5 хв".
            const next = Number(event.currentTarget.value);
            setUnit(next);
            if (amount !== '') onChange(amount * next);
          }}
        />
      </Group>
    </Input.Wrapper>
  );
}
