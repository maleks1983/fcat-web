import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Code,
  CopyButton,
  Group,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconCopy, IconDownload, IconSearch } from '@tabler/icons-react';
import { firmwareApi, keys } from '../api/endpoints';
import type { Firmware } from '../api/types';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { MCU_LABELS, WORK_MODE_LABELS } from '../lib/labels';
import { matchesSearch } from '../lib/format';
import { notifyError } from '../lib/notify';

export default function FirmwareLibraryPage() {
  const query = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
  const [search, setSearch] = useState('');
  const [mcu, setMcu] = useState('all');

  const list = useMemo(
    () =>
      (query.data ?? [])
        .filter((fw) => mcu === 'all' || fw.mcuType === mcu)
        .filter((fw) => matchesSearch(search, fw.name, fw.description, fw.fileName))
        .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true })),
    [query.data, search, mcu],
  );

  return (
    <Stack gap="lg">
      <PageHeader title="Прошивки" description="Бібліотека прошивок для завантаження" />
      <Group gap="sm" wrap="wrap">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Пошук прошивки"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          style={{ flex: 1, minWidth: 220, maxWidth: 400 }}
        />
        <SegmentedControl
          value={mcu}
          onChange={setMcu}
          data={[
            { value: 'all', label: 'Усі' },
            { value: 'C011', label: 'C011' },
            { value: 'G030', label: 'G030' },
          ]}
        />
      </Group>

      {query.isLoading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={170} radius="lg" />
          ))}
        </SimpleGrid>
      ) : list.length === 0 ? (
        <EmptyState icon={<IconSearch size={28} color="var(--mantine-color-dimmed)" />} text="Прошивок не знайдено" />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {list.map((fw) => (
            <FirmwareCard key={fw.id} firmware={fw} />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function FirmwareCard({ firmware: fw }: { firmware: Firmware }) {
  const [busy, setBusy] = useState(false);

  const params = [
    fw.safetyTimerSeconds !== null && `Таймер безпеки ${fw.safetyTimerSeconds} с`,
    fw.combatModeActivationTimeSeconds !== null && `Активація ${fw.combatModeActivationTimeSeconds} с`,
    fw.selfDestructionTimeSeconds !== null && `Самоліквідація ${fw.selfDestructionTimeSeconds} с`,
    fw.inertialActivationEnabled &&
      `Інерційне${fw.inertialActivationSensitivityG ? ` ${fw.inertialActivationSensitivityG} G` : ''}`,
  ].filter(Boolean) as string[];

  return (
    <Card withBorder padding="md" radius="lg">
      <Stack gap="xs" h="100%">
        <Group gap={6}>
          {fw.mcuType && (
            <Badge variant="light" tt="none">
              {MCU_LABELS[fw.mcuType]}
            </Badge>
          )}
          {fw.workMode && (
            <Badge variant="outline" color="gray" tt="none">
              {WORK_MODE_LABELS[fw.workMode]}
            </Badge>
          )}
        </Group>
        <Text fw={700} lh={1.3}>
          {fw.name}
        </Text>
        {fw.description && (
          <Text size="sm" c="dimmed" lineClamp={3}>
            {fw.description}
          </Text>
        )}
        {params.length > 0 && (
          <Group gap={4}>
            {params.map((param) => (
              <Badge key={param} size="sm" variant="default" tt="none" fw={500}>
                {param}
              </Badge>
            ))}
          </Group>
        )}
        <div style={{ flex: 1 }} />
        {fw.dataChecksumSha256 && (
          <Group gap={4} wrap="nowrap">
            <Code style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {fw.dataChecksumSha256}
            </Code>
            <CopyButton value={fw.dataChecksumSha256}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? 'Скопійовано' : 'Копіювати SHA-256'}>
                  <Button size="compact-xs" variant="subtle" color={copied ? 'teal' : 'gray'} onClick={copy}>
                    <IconCopy size={14} />
                  </Button>
                </Tooltip>
              )}
            </CopyButton>
          </Group>
        )}
        <Button
          variant="light"
          leftSection={<IconDownload size={16} />}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await firmwareApi.download(fw);
            } catch (error) {
              notifyError(error, 'Не вдалося завантажити');
            } finally {
              setBusy(false);
            }
          }}
        >
          Завантажити {fw.fileName ? `(${fw.fileName})` : ''}
        </Button>
      </Stack>
    </Card>
  );
}
