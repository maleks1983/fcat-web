import { useState } from 'react';
import { ActionIcon, Anchor, FileButton, Group, Input, Text, Tooltip } from '@mantine/core';
import { IconPaperclip, IconUpload, IconX } from '@tabler/icons-react';
import { notifyError } from '../lib/notify';

interface Props {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  upload: (file: File) => Promise<{ url: string }>;
  accept?: string;
}

/** A field holding the URL of an uploaded file: upload, open, or clear. */
export function FileUrlInput({ label, value, onChange, upload, accept }: Props) {
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const result = await upload(file);
      onChange(result.url);
    } catch (error) {
      notifyError(error, 'Не вдалося завантажити файл');
    } finally {
      setBusy(false);
    }
  };

  const name = value ? decodeURIComponent(value.split('/').pop() ?? value) : null;

  return (
    <Input.Wrapper label={label}>
      <Group
        gap="xs"
        wrap="nowrap"
        px="sm"
        py={6}
        style={{
          border: '1px solid var(--mantine-color-default-border)',
          borderRadius: 'var(--mantine-radius-md)',
          minHeight: 36,
        }}
      >
        <IconPaperclip size={16} color="var(--mantine-color-dimmed)" style={{ flex: 'none' }} />
        {name ? (
          <Anchor href={value!} target="_blank" size="sm" style={{ flex: 1, minWidth: 0 }} truncate>
            {name}
          </Anchor>
        ) : (
          <Text size="sm" c="dimmed" style={{ flex: 1 }}>
            Файл не вибрано
          </Text>
        )}
        <FileButton onChange={(file) => void pick(file)} accept={accept}>
          {(props) => (
            <Tooltip label="Завантажити файл">
              <ActionIcon {...props} variant="light" loading={busy} aria-label="Завантажити">
                <IconUpload size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </FileButton>
        {value && (
          <Tooltip label="Прибрати">
            <ActionIcon variant="subtle" color="gray" onClick={() => onChange(null)} aria-label="Прибрати">
              <IconX size={16} />
            </ActionIcon>
          </Tooltip>
        )}
      </Group>
    </Input.Wrapper>
  );
}
