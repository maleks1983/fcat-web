import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ActionIcon, Combobox, Group, Kbd, Loader, Modal, Text, TextInput, useCombobox } from '@mantine/core';
import { useDebouncedValue, useMediaQuery } from '@mantine/hooks';
import {
  IconAddressBook,
  IconBox,
  IconCalendarEvent,
  IconCpu2,
  IconPackage,
  IconSearch,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router';
import { searchApi } from '../api/endpoints';
import type { SearchResult } from '../api/types';

const ICONS: Record<SearchResult['type'], React.ReactNode> = {
  BOARD: <IconCpu2 size={18} />,
  BOX: <IconBox size={18} />,
  TASK: <IconCalendarEvent size={18} />,
  ORDER: <IconPackage size={18} />,
  CLIENT: <IconAddressBook size={18} />,
};

/** A barcode scanner types like a keyboard, but fast: under this many ms between keys. */
const SCANNER_GAP_MS = 40;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * One field for the whole app: a board serial, a box, a waybill, a task number, a client.
 * Ctrl+K (or /) jumps to it. A scan anywhere on the page (fast keys ending in Enter) is
 * searched too, and a scan that finds exactly one thing opens it straight away.
 */
export function GlobalSearch() {
  const navigate = useNavigate();
  const phone = useMediaQuery('(max-width: 48em)');
  const [value, setValue] = useState('');
  const [modal, setModal] = useState(false);
  const [debounced] = useDebouncedValue(value.trim(), 250);
  const input = useRef<HTMLInputElement>(null);
  const combobox = useCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });

  const queryClient = useQueryClient();
  const q = debounced;
  const results = useQuery({
    queryKey: ['search', q],
    queryFn: () => searchApi.search(q),
    enabled: q.length >= 1,
    staleTime: 10_000,
  });

  const open = (result: SearchResult) => {
    navigate(result.link);
    setValue('');
    setModal(false);
    combobox.closeDropdown();
    input.current?.blur();
  };

  // A scanned code is searched at once: the only hit opens straight away, several are listed.
  const scan = async (code: string) => {
    const hits = await queryClient
      .fetchQuery({ queryKey: ['search', code], queryFn: () => searchApi.search(code), staleTime: 10_000 })
      .catch(() => []);
    if (hits.length === 1) {
      open(hits[0]);
      return;
    }
    setValue(code);
    if (phone) setModal(true);
    else {
      input.current?.focus();
      combobox.openDropdown();
    }
  };
  const scanRef = useRef(scan);
  useEffect(() => {
    scanRef.current = scan;
  });

  // Ctrl+K or / focuses the field; fast keys ending in Enter outside any field are a scan.
  useEffect(() => {
    let buffer = '';
    let last = 0;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (phone) setModal(true);
        else input.current?.focus();
        return;
      }
      if (isTyping(event.target)) return;
      if (event.key === '/' && !event.ctrlKey) {
        event.preventDefault();
        if (phone) setModal(true);
        else input.current?.focus();
        return;
      }
      const now = Date.now();
      if (now - last > SCANNER_GAP_MS * 3) buffer = '';
      last = now;
      if (event.key === 'Enter') {
        if (buffer.length >= 4) {
          event.preventDefault();
          void scanRef.current(buffer);
        }
        buffer = '';
      } else if (event.key.length === 1) {
        buffer += event.key;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phone]);

  const items = results.data ?? [];
  const field = (
    <Combobox
      store={combobox}
      onOptionSubmit={(key) => {
        const hit = items.find((item) => `${item.type}:${item.key}` === key);
        if (hit) open(hit);
      }}
      withinPortal={!phone}
    >
      <Combobox.Target>
        <TextInput
          ref={input}
          value={value}
          onChange={(event) => {
            setValue(event.currentTarget.value);
            combobox.openDropdown();
            combobox.updateSelectedOptionIndex();
          }}
          onFocus={() => value && combobox.openDropdown()}
          onBlur={() => combobox.closeDropdown()}
          onKeyDown={(event) => {
            // Enter with nothing chosen opens the first hit (what a scanner into the field needs).
            if (event.key === 'Enter' && combobox.getSelectedOptionIndex() < 0 && items.length > 0) {
              event.preventDefault();
              open(items[0]);
            }
            if (event.key === 'Escape') {
              setValue('');
              input.current?.blur();
            }
          }}
          placeholder="Плата, коробка, ТТН, клієнт…"
          leftSection={<IconSearch size={16} />}
          rightSection={
            results.isFetching ? (
              <Loader size={14} />
            ) : phone ? null : (
              <Kbd size="xs" style={{ opacity: 0.6 }}>
                Ctrl K
              </Kbd>
            )
          }
          rightSectionWidth={phone ? undefined : 56}
          w={phone ? '100%' : 340}
          radius="xl"
          aria-label="Пошук"
          data-autofocus={phone ? true : undefined}
        />
      </Combobox.Target>
      <Combobox.Dropdown hidden={!q}>
        <Combobox.Options>
          {items.length === 0 ? (
            <Combobox.Empty>{results.isFetching ? 'Шукаю…' : 'Нічого не знайдено'}</Combobox.Empty>
          ) : (
            items.map((item) => (
              <Combobox.Option key={`${item.type}:${item.key}`} value={`${item.type}:${item.key}`}>
                <Group gap="sm" wrap="nowrap">
                  <Text c="dimmed" lh={0}>
                    {ICONS[item.type]}
                  </Text>
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" fw={600} truncate>
                      {item.title}
                    </Text>
                    <Text size="xs" c="dimmed" truncate>
                      {item.subtitle}
                    </Text>
                  </div>
                </Group>
              </Combobox.Option>
            ))
          )}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );

  if (!phone) return field;
  return (
    <>
      <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Пошук" onClick={() => setModal(true)}>
        <IconSearch size={20} />
      </ActionIcon>
      <Modal opened={modal} onClose={() => setModal(false)} title="Пошук" yOffset="8vh">
        {field}
      </Modal>
    </>
  );
}
