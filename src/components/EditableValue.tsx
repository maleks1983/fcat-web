import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ActionIcon,
  Box,
  Group,
  Loader,
  MultiSelect,
  NumberInput,
  Select,
  Switch,
  Textarea,
  TextInput,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { DateInput, DateTimePicker } from '@mantine/dates';
import { IconCheck, IconPencil, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { DurationInput } from './DurationInput';
import classes from './EditableValue.module.css';

export type Option = { value: string; label: string };

export type EditorSpec =
  | { type: 'text'; placeholder?: string }
  | { type: 'textarea' }
  | { type: 'number'; min?: number; max?: number; step?: number; decimalScale?: number }
  /** Seconds, typed as seconds, minutes or hours. */
  | { type: 'duration' }
  | { type: 'boolean' }
  | { type: 'select'; options: Option[]; clearable?: boolean }
  | { type: 'multiselect'; options: Option[] }
  | { type: 'date'; clearable?: boolean }
  /** Date and time; saved as a local ISO date-time (YYYY-MM-DDTHH:mm:ss). */
  | { type: 'datetime'; clearable?: boolean };

interface Props {
  /** Current value in its raw form (string, number, boolean, string[], ISO date). */
  value: unknown;
  /** What is shown while not editing. */
  display: ReactNode;
  editor: EditorSpec;
  /** Saves the new value; reject to keep the editor open. */
  onSave: (value: unknown) => Promise<void>;
  disabled?: boolean;
}

/**
 * A value that turns into an input when clicked. Text and numbers save on Enter or when focus
 * leaves; switches, lists and dates save at once. Escape cancels.
 */
export function EditableValue({ value, display, editor, onSave, disabled }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<unknown>(value);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const commit = async (next: unknown) => {
    if (savingRef.current) return;
    if (isSame(next, value)) {
      setEditing(false);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(next);
      setEditing(false);
    } catch {
      // The caller (useAction) has already shown the error; go back to the saved value.
      setDraft(value);
    } finally {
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
    return (
      <Group gap={6} wrap="nowrap" onClick={(event) => event.stopPropagation()}>
        <Switch
          checked={Boolean(value)}
          disabled={disabled || saving}
          onChange={(event) => void commit(event.currentTarget.checked)}
          aria-label="Перемкнути"
        />
        {saving && <Loader size={14} />}
      </Group>
    );
  }

  if (!editing || disabled) {
    return (
      <UnstyledButton
        className={classes.display}
        data-disabled={disabled || undefined}
        onClick={(event) => {
          event.stopPropagation();
          if (disabled) return;
          // The draft starts from the current value each time editing opens.
          setDraft(value);
          setEditing(true);
        }}
        title={disabled ? undefined : 'Натисніть, щоб змінити'}
      >
        <Box component="span" className={classes.value}>
          {display}
        </Box>
        {!disabled && <IconPencil size={14} className={classes.pencil} />}
      </UnstyledButton>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    } else if (event.key === 'Enter' && editor.type !== 'textarea') {
      event.preventDefault();
      void commit(draft);
    } else if (event.key === 'Enter' && editor.type === 'textarea' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void commit(draft);
    }
  };

  const common = {
    size: 'xs' as const,
    autoFocus: true,
    disabled: saving,
    onKeyDown,
    className: classes.input,
  };

  let input: ReactNode;
  switch (editor.type) {
    case 'text':
      input = (
        <TextInput
          {...common}
          value={String(draft ?? '')}
          placeholder={editor.placeholder}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => void commit(draft)}
        />
      );
      break;
    case 'textarea':
      input = (
        <Textarea
          {...common}
          autosize
          minRows={2}
          value={String(draft ?? '')}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => void commit(draft)}
        />
      );
      break;
    case 'number':
      input = (
        <NumberInput
          {...common}
          value={draft === null || draft === undefined ? '' : Number(draft)}
          min={editor.min}
          max={editor.max}
          step={editor.step}
          decimalScale={editor.decimalScale}
          onChange={(next) => setDraft(next === '' ? null : Number(next))}
          onBlur={() => void commit(draft)}
        />
      );
      break;
    case 'duration':
      input = (
        <DurationInput
          {...common}
          value={draft === null || draft === undefined ? '' : Number(draft)}
          onChange={(next) => setDraft(next === '' ? null : next)}
          onBlur={() => void commit(draft)}
        />
      );
      break;
    case 'select':
      input = (
        <Select
          {...common}
          data={editor.options}
          value={draft === null || draft === undefined ? null : String(draft)}
          clearable={editor.clearable}
          searchable
          dropdownOpened
          comboboxProps={{ withinPortal: true }}
          onChange={(next) => void commit(next)}
          onBlur={cancel}
        />
      );
      break;
    case 'multiselect':
      input = (
        <MultiSelect
          {...common}
          data={editor.options}
          value={(draft as string[]) ?? []}
          searchable
          comboboxProps={{ withinPortal: true }}
          onChange={(next) => setDraft(next)}
          onBlur={() => void commit(draft)}
        />
      );
      break;
    case 'date':
      input = (
        <DateInput
          {...common}
          valueFormat="DD.MM.YYYY"
          value={draft ? dayjs(String(draft)).toDate() : null}
          clearable={editor.clearable ?? true}
          popoverProps={{ withinPortal: true }}
          onChange={(next) => void commit(next ? dayjs(next).format('YYYY-MM-DD') : null)}
          onBlur={cancel}
        />
      );
      break;
    case 'datetime':
      input = (
        <DateTimePicker
          {...common}
          valueFormat="DD.MM.YYYY HH:mm"
          withSeconds={false}
          value={draft ? dayjs(String(draft)).toDate() : null}
          clearable={editor.clearable}
          popoverProps={{ withinPortal: true }}
          onChange={(next) => setDraft(next ? dayjs(next).format('YYYY-MM-DDTHH:mm:ss') : null)}
        />
      );
      break;
  }

  return (
    <Group gap={4} wrap="nowrap" onClick={(event) => event.stopPropagation()}>
      <Box style={{ flex: 1, minWidth: 90 }}>{input}</Box>
      {saving ? (
        <Loader size={14} />
      ) : (
        (editor.type === 'text' || editor.type === 'textarea' || editor.type === 'number' ||
          editor.type === 'duration' || editor.type === 'multiselect' || editor.type === 'datetime') && (
          <>
            <Tooltip label="Зберегти (Enter)">
              <ActionIcon
                size="sm"
                variant="light"
                color="teal"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void commit(draft)}
                aria-label="Зберегти"
              >
                <IconCheck size={14} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Скасувати (Esc)">
              <ActionIcon
                size="sm"
                variant="subtle"
                color="gray"
                onMouseDown={(event) => event.preventDefault()}
                onClick={cancel}
                aria-label="Скасувати"
              >
                <IconX size={14} />
              </ActionIcon>
            </Tooltip>
          </>
        )
      )}
    </Group>
  );
}

function isSame(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
  }
  const norm = (v: unknown) => {
    if (v === '' || v === undefined) return null;
    if (typeof v === 'string' && /^d{4}-d{2}-d{2}Td{2}:d{2}/.test(v)) return v.slice(0, 16);
    return v;
  };
  return String(norm(a)) === String(norm(b));
}
