import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Code,
  CopyButton,
  Group,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconCopy, IconDownload, IconPlus, IconSearch } from '@tabler/icons-react';
import { firmwareApi, keys } from '../api/endpoints';
import type { Firmware } from '../api/types';
import { useAuth } from '../auth/auth';
import { PageHeader } from '../components/common';
import { useFirmwareFilters } from '../components/FirmwareFilters';
import { EmptyState } from '../components/Section';
import { MCU_LABELS, WORK_MODE_LABELS } from '../lib/labels';
import { formatTimer, matchesSearch } from '../lib/format';
import { notifyError } from '../lib/notify';
import { FirmwareForm } from './admin/FirmwareSection';

export default function FirmwareLibraryPage() {
  const { isAdmin } = useAuth();
  // Only an admin may look into the archive: it is not for flashing.
  const [showArchived, setShowArchived] = useState(false);
  const withArchived = isAdmin && showArchived;
  const query = useQuery({
    queryKey: withArchived ? [...keys.firmware, 'with-archived'] : keys.firmware,
    queryFn: withArchived ? firmwareApi.listWithArchived : firmwareApi.list,
  });
  const [search, setSearch] = useState('');
  const filters = useFirmwareFilters();
  const [adding, setAdding] = useState(false);

  const list = (query.data ?? [])
    .filter(filters.matches)
    .filter((fw) =>
      matchesSearch(search, fw.name, fw.description, fw.fileName, fw.boardTypeName, fw.dataChecksumSha256),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true }));

  return (
    <Stack gap="lg">
      <PageHeader
        title="Прошивки"
        description="Бібліотека прошивок для завантаження"
        actions={
          // Flashers see this page too, but only an admin manages the library.
          isAdmin && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
              Додати прошивку
            </Button>
          )
        }
      />
      <Group gap="sm" wrap="wrap">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Пошук прошивки"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          style={{ flex: 1, minWidth: 220, maxWidth: 400 }}
        />
        {filters.controls}
        {isAdmin && (
          <Switch
            label="Показати архів"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.currentTarget.checked)}
          />
        )}
      </Group>
      {!query.isLoading && (
        <Text size="sm" c="dimmed">
          Знайдено: {list.length} з {query.data?.length ?? 0}
        </Text>
      )}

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
      {adding && <FirmwareForm firmware={null} onClose={() => setAdding(false)} />}
    </Stack>
  );
}

function FirmwareCard({ firmware: fw }: { firmware: Firmware }) {
  const [busy, setBusy] = useState(false);

  const params = [
    fw.safetyTimerSeconds !== null && `Таймер безпеки ${formatTimer(fw.safetyTimerSeconds)}`,
    fw.combatModeActivationTimeSeconds !== null && `Активація ${formatTimer(fw.combatModeActivationTimeSeconds)}`,
    fw.selfDestructionTimeSeconds !== null && `Самоліквідація ${formatTimer(fw.selfDestructionTimeSeconds)}`,
    fw.inertialActivationEnabled &&
      `Інерційне${fw.inertialActivationSensitivityG ? ` ${fw.inertialActivationSensitivityG} G` : ''}`,
    fw.impactActivationThresholdMilliG != null &&
      `Поріг ${fw.impactActivationThresholdMilliG / 1000} G`,
    fw.activatorSelfInitiationTimerSeconds != null &&
      `Самоініціація ${formatTimer(fw.activatorSelfInitiationTimerSeconds)}`,
    fw.signalLastSeenTimeoutEnabled && 'Контроль втрати сигналу 5 с',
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
          {fw.boardTypeName && (
            <Badge variant="outline" color="gray" tt="none">
              {fw.boardTypeName}
            </Badge>
          )}
          {fw.archived && (
            <Badge variant="light" color="gray">
              Архів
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
