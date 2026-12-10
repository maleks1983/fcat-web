import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Code,
  Divider,
  FileInput,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconArchive, IconArchiveOff, IconDownload, IconFileUpload, IconPlus } from '@tabler/icons-react';
import { boardTypesApi, firmwareApi, keys } from '../../api/endpoints';
import type { Firmware, FirmwareSave, McuType, WorkMode } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import { useFirmwareFilters } from '../../components/FirmwareFilters';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { DurationInput } from '../../components/DurationInput';
import { formatTimer } from '../../lib/format';
import { MCU_LABELS, WORK_MODE_LABELS, toOptions } from '../../lib/labels';
import { useAction } from '../../lib/mutations';
import { confirmAction, notifyError } from '../../lib/notify';
import { boardFirmwareProfile, buildFcat2FirmwareName } from '../../lib/firmwareProfiles';

const MCU_OPTIONS = toOptions(MCU_LABELS);
const MODE_OPTIONS = toOptions(WORK_MODE_LABELS);

/** The backend replaces every field on update: always send the whole record. */
function toSave(fw: Firmware): FirmwareSave {
  const { id: _id, fileName: _file, dataChecksumSha256: _sum, archived: _archived, ...rest } = fw;
  return rest;
}

export function FirmwareSection() {
  const [showArchived, setShowArchived] = useState(false);
  const query = useQuery({
    queryKey: showArchived ? [...keys.firmware, 'with-archived'] : keys.firmware,
    queryFn: showArchived ? firmwareApi.listWithArchived : firmwareApi.list,
  });
  const [editing, setEditing] = useState<Firmware | 'new' | null>(null);
  const filters = useFirmwareFilters();

  const update = useAction(
    ({ id, dto }: { id: number; dto: FirmwareSave }) => firmwareApi.update(id, dto),
    { invalidate: [keys.firmware, keys.products], success: 'Збережено' },
  );
  const archiveAction = useAction(firmwareApi.archive, {
    invalidate: [keys.firmware, keys.products],
    success: 'Прошивку перенесено в архів',
  });
  const restore = useAction(firmwareApi.restore, {
    invalidate: [keys.firmware, keys.products],
    success: 'Прошивку повернено в бібліотеку',
  });
  /** Firmware is never deleted: boards flashed with it keep it. */
  const archive = async (fw: Firmware) => {
    const confirmed = await confirmAction({
      title: 'Перенести прошивку в архів?',
      message: `«${fw.name}» зникне з бібліотеки, і нею більше не можна буде шити. Прошиті нею плати збережуть свою прошивку.`,
      confirmLabel: 'В архів',
    });
    if (confirmed) await archiveAction.run(fw.id).catch(() => undefined);
  };

  const columns: Column<Firmware>[] = [
    {
      key: 'name',
      label: 'Назва',
      editor: { type: 'text' },
      render: (fw) => (
        <Group gap={6} wrap="nowrap">
          <Text size="sm">{fw.name}</Text>
          {fw.archived && (
            <Badge size="xs" color="gray" variant="light">
              Архів
            </Badge>
          )}
        </Group>
      ),
    },
    { key: 'boardTypeName', label: 'Тип плати', render: (fw) => fw.boardTypeName || '—', hideOnMobile: true },
    {
      key: 'mcuType',
      label: 'МК',
      editor: { type: 'select', options: MCU_OPTIONS, clearable: true },
      render: (fw) =>
        fw.mcuType ? (
          <Badge variant="light" tt="none">
            {MCU_LABELS[fw.mcuType]}
          </Badge>
        ) : (
          '—'
        ),
    },
    {
      key: 'workMode',
      label: 'Режим',
      editor: { type: 'select', options: MODE_OPTIONS, clearable: true },
      render: (fw) => (fw.workMode ? WORK_MODE_LABELS[fw.workMode] : '—'),
    },
    {
      key: 'safetyTimerSeconds',
      label: 'Таймер безпеки',
      editor: { type: 'duration' },
      render: (fw) => formatTimer(fw.safetyTimerSeconds),
      hideOnMobile: true,
    },
    {
      key: 'selfDestructionTimeSeconds',
      label: 'Самоліквідація',
      editor: { type: 'duration' },
      render: (fw) => formatTimer(fw.selfDestructionTimeSeconds),
      hideOnMobile: true,
    },
    { key: 'inertialActivationEnabled', label: 'Інерційне', editor: { type: 'boolean' } },
    {
      key: 'fileName',
      label: 'Файл',
      render: (fw) => (
        <Text size="xs" ff="monospace" c="dimmed" lineClamp={1} maw={220}>
          {fw.fileName || '—'}
        </Text>
      ),
      hideOnMobile: true,
    },
    {
      key: 'description',
      label: 'Опис',
      editor: { type: 'textarea' },
      render: (fw) => (
        <Text size="sm" lineClamp={2} maw={280}>
          {fw.description || '—'}
        </Text>
      ),
      hideOnMobile: true,
    },
  ];

  return (
    <>
      <DataTable
        rows={query.data?.filter(filters.matches)}
        loading={query.isLoading}
        error={query.error}
        columns={columns}
        rowKey={(fw) => fw.id}
        initialSort={{ key: 'name', direction: 'asc' }}
        searchPlaceholder="Пошук прошивки"
        onCellSave={(fw, key, value) =>
          update.run({ id: fw.id, dto: { ...toSave(fw), [key]: value } }).then(() => undefined)
        }
        rowActions={(fw) => (
          <RowActions onEdit={fw.archived ? undefined : () => setEditing(fw)}>
            <Tooltip label="Завантажити .hex">
              <ActionIcon
                variant="subtle"
                color="teal"
                onClick={() => firmwareApi.download(fw).catch((error) => notifyError(error))}
                aria-label="Завантажити"
              >
                <IconDownload size={18} />
              </ActionIcon>
            </Tooltip>
            {fw.archived ? (
              <Tooltip label="Повернути в бібліотеку">
                <ActionIcon
                  variant="subtle"
                  onClick={() => restore.run(fw.id).catch(() => undefined)}
                  aria-label="Повернути в бібліотеку"
                >
                  <IconArchiveOff size={18} />
                </ActionIcon>
              </Tooltip>
            ) : (
              <Tooltip label="В архів">
                <ActionIcon variant="subtle" color="orange" onClick={() => archive(fw)} aria-label="В архів">
                  <IconArchive size={18} />
                </ActionIcon>
              </Tooltip>
            )}
          </RowActions>
        )}
        toolbar={
          <Group gap="sm" wrap="wrap">
            {filters.controls}
            <Switch
              label="Показати архів"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.currentTarget.checked)}
            />
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Додати прошивку
            </Button>
          </Group>
        }
      />
      {editing && (
        <FirmwareForm firmware={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

interface FormValues {
  file: File | null;
  name: string;
  description: string;
  mcuType: McuType | null;
  workMode: WorkMode | null;
  safetyTimerSeconds: number | '';
  combatModeActivationTimeSeconds: number | '';
  powerButtonHoldTimeSeconds: number | '';
  selfDestructionTimeSeconds: number | '';
  inertialActivationEnabled: boolean;
  highPassFilterEnabled: boolean;
  inertialActivationSensitivityG: number | '';
  disarmResetsSelfInitiation: boolean;
  signalLostResetsSelfInitiation: boolean;
  extendedModeOnly: boolean;
  accelerometerEnabled: boolean;
  noSelfInitiation: boolean;
  useExternalSwitch: boolean;
  impactActivationThresholdMilliG: number | '';
  activatorSelfInitiationTimerSeconds: number | '';
  activationDelaySeconds: number | '';
  preArmMinDurationSeconds: number | '';
  signalLastSeenTimeoutEnabled: boolean;
  boardTypeId: string | null;
}

const num = (value: number | '' | null | undefined) =>
  value === '' || value === null || value === undefined ? null : Number(value);

export function FirmwareForm({ firmware, onClose }: { firmware: Firmware | null; onClose: () => void }) {
  const isPhone = useMediaQuery('(max-width: 36em)');
  const boardTypes = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
  const save = useAction(
    (dto: FirmwareSave) => (firmware ? firmwareApi.update(firmware.id, dto) : firmwareApi.create(dto)),
    { invalidate: [keys.firmware, keys.products], success: 'Прошивку збережено' },
  );

  const form = useForm<FormValues>({
    initialValues: {
      file: null,
      name: firmware?.name ?? '',
      description: firmware?.description ?? '',
      mcuType: firmware?.mcuType ?? null,
      workMode: firmware?.workMode ?? null,
      safetyTimerSeconds: firmware?.safetyTimerSeconds ?? '',
      combatModeActivationTimeSeconds: firmware?.combatModeActivationTimeSeconds ?? '',
      powerButtonHoldTimeSeconds: firmware?.powerButtonHoldTimeSeconds ?? '',
      selfDestructionTimeSeconds: firmware?.selfDestructionTimeSeconds ?? '',
      inertialActivationEnabled: Boolean(firmware?.inertialActivationEnabled),
      highPassFilterEnabled: Boolean(firmware?.highPassFilterEnabled),
      inertialActivationSensitivityG: firmware?.inertialActivationSensitivityG ?? '',
      disarmResetsSelfInitiation: firmware ? Boolean(firmware.disarmResetsSelfInitiation) : true,
      signalLostResetsSelfInitiation: Boolean(firmware?.signalLostResetsSelfInitiation),
      extendedModeOnly: Boolean(firmware?.extendedModeOnly),
      accelerometerEnabled: Boolean(firmware?.accelerometerEnabled),
      noSelfInitiation: Boolean(firmware?.noSelfInitiation),
      useExternalSwitch: Boolean(firmware?.useExternalSwitch),
      impactActivationThresholdMilliG: firmware?.impactActivationThresholdMilliG ?? '',
      activatorSelfInitiationTimerSeconds: firmware?.activatorSelfInitiationTimerSeconds ?? '',
      activationDelaySeconds: firmware?.activationDelaySeconds ?? '',
      preArmMinDurationSeconds: firmware?.preArmMinDurationSeconds ?? '',
      signalLastSeenTimeoutEnabled: Boolean(firmware?.signalLastSeenTimeoutEnabled),
      boardTypeId: firmware?.boardTypeId ? String(firmware.boardTypeId) : null,
    },
    validate: {
      file: (value) => (!firmware && !value ? 'Оберіть файл прошивки' : null),
      boardTypeId: (value) => (!value ? 'Оберіть тип плати' : null),
    },
  });

  const values = form.values;
  const selectedBoardType = useMemo(
    () => (boardTypes.data ?? []).find((type) => String(type.id) === values.boardTypeId),
    [boardTypes.data, values.boardTypeId],
  );
  const isFcat2 = boardFirmwareProfile(selectedBoardType) === 'FCAT2';
  const generatedFcat2Name = buildFcat2FirmwareName(values);
  const combat = values.combatModeActivationTimeSeconds !== '';
  const inertial = values.inertialActivationEnabled;

  const submit = form.onSubmit(async (v) => {
    if (isFcat2) {
      const required: Array<[keyof FormValues, number | '']> = [
        ['impactActivationThresholdMilliG', v.impactActivationThresholdMilliG],
        ['powerButtonHoldTimeSeconds', v.powerButtonHoldTimeSeconds],
        ['safetyTimerSeconds', v.safetyTimerSeconds],
        ['activatorSelfInitiationTimerSeconds', v.activatorSelfInitiationTimerSeconds],
        ['activationDelaySeconds', v.activationDelaySeconds],
        ['preArmMinDurationSeconds', v.preArmMinDurationSeconds],
      ];
      let invalid = false;
      for (const [field, value] of required) {
        if (value === '') {
          form.setFieldError(field, 'Вкажіть значення');
          invalid = true;
        }
      }
      if (invalid) return;
    }
    try {
      await save.run({
        file: v.file,
        name: isFcat2 ? buildFcat2FirmwareName(v) : v.name.trim(),
        description: v.description || null,
        mcuType: isFcat2 ? 'C011' : v.mcuType,
        workMode: isFcat2 ? null : v.workMode,
        safetyTimerSeconds: num(v.safetyTimerSeconds),
        combatModeActivationTimeSeconds: isFcat2 ? null : num(v.combatModeActivationTimeSeconds),
        powerButtonHoldTimeSeconds: num(v.powerButtonHoldTimeSeconds),
        selfDestructionTimeSeconds: isFcat2 ? null : num(v.selfDestructionTimeSeconds),
        inertialActivationEnabled: isFcat2 ? false : v.inertialActivationEnabled,
        highPassFilterEnabled: !isFcat2 && v.inertialActivationEnabled && v.highPassFilterEnabled,
        inertialActivationSensitivityG: !isFcat2 && v.inertialActivationEnabled ? num(v.inertialActivationSensitivityG) : null,
        disarmResetsSelfInitiation: isFcat2 ? v.disarmResetsSelfInitiation : combat && v.disarmResetsSelfInitiation,
        signalLostResetsSelfInitiation: !isFcat2 && combat && v.signalLostResetsSelfInitiation,
        extendedModeOnly: isFcat2 && v.extendedModeOnly,
        accelerometerEnabled: isFcat2 && v.accelerometerEnabled,
        noSelfInitiation: isFcat2 && v.noSelfInitiation,
        useExternalSwitch: isFcat2 && v.useExternalSwitch,
        impactActivationThresholdMilliG: isFcat2 ? num(v.impactActivationThresholdMilliG) : null,
        activatorSelfInitiationTimerSeconds: isFcat2 ? num(v.activatorSelfInitiationTimerSeconds) : null,
        activationDelaySeconds: isFcat2 ? num(v.activationDelaySeconds) : null,
        preArmMinDurationSeconds: isFcat2 ? num(v.preArmMinDurationSeconds) : null,
        signalLastSeenTimeoutEnabled: isFcat2 && v.signalLastSeenTimeoutEnabled,
        boardTypeId: v.boardTypeId ? Number(v.boardTypeId) : null,
      });
      onClose();
    } catch {
      /* shown */
    }
  });

  return (
    <Modal
      opened
      onClose={onClose}
      title={firmware ? 'Редагування прошивки' : 'Нова прошивка'}
      size="xl"
      fullScreen={isPhone}
    >
      <form onSubmit={submit}>
        <Stack>
          {firmware?.dataChecksumSha256 ? (
            <Text size="xs" c="dimmed">
              Файл змінити не можна, бо ним уже могли прошити плати. Новий файл додайте як нову прошивку.
            </Text>
          ) : (
            <FileInput
              label="Файл прошивки"
              withAsterisk={!firmware}
              placeholder={firmware?.fileName ?? 'Оберіть .hex файл'}
              leftSection={<IconFileUpload size={16} />}
              accept=".hex,.bin"
              clearable
              {...form.getInputProps('file')}
            />
          )}
          {firmware?.dataChecksumSha256 && (
            <Text size="xs" c="dimmed">
              SHA-256: <Code>{firmware.dataChecksumSha256}</Code>
            </Text>
          )}
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <Select label="Тип плати" data={(boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name }))} searchable withAsterisk {...form.getInputProps('boardTypeId')} />
            <TextInput
              label="Назва"
              placeholder="Порожня — з назви файлу"
              value={isFcat2 ? generatedFcat2Name : values.name}
              readOnly={isFcat2}
              description={isFcat2 ? 'Формується автоматично з параметрів FCAT2.' : undefined}
              onChange={(event) => form.setFieldValue('name', event.currentTarget.value)}
            />
            {isFcat2 ? (
              <TextInput label="Мікроконтролер" value="STM32C011" readOnly />
            ) : (
              <Select label="Мікроконтролер" data={MCU_OPTIONS} clearable {...form.getInputProps('mcuType')} />
            )}
            {!isFcat2 && <Select label="Режим роботи" data={MODE_OPTIONS} clearable {...form.getInputProps('workMode')} />}
          </SimpleGrid>
          <Textarea label="Опис" autosize minRows={2} {...form.getInputProps('description')} />

          {isFcat2 ? (
            <>
              <Divider label="Параметри FCAT2" labelPosition="left" />
              <Group gap="xl">
                <Switch label="Лише Extended Mode" {...form.getInputProps('extendedModeOnly', { type: 'checkbox' })} />
                <Switch label="Акселерометр" {...form.getInputProps('accelerometerEnabled', { type: 'checkbox' })} />
                <Switch label="Без самоініціації" {...form.getInputProps('noSelfInitiation', { type: 'checkbox' })} />
                <Switch label="Зовнішній перемикач" {...form.getInputProps('useExternalSwitch', { type: 'checkbox' })} />
                <Switch label="Роззброєння скидає самоініціацію" {...form.getInputProps('disarmResetsSelfInitiation', { type: 'checkbox' })} />
                <Switch label="Контроль втрати сигналу (5 с)" {...form.getInputProps('signalLastSeenTimeoutEnabled', { type: 'checkbox' })} />
              </Group>
              <SimpleGrid cols={{ base: 2, sm: 3 }}>
                <NumberInput label="Поріг удару, mG" description="6000–16000, крок 500 mG" min={6000} max={16000} step={500} withAsterisk {...form.getInputProps('impactActivationThresholdMilliG')} />
                <DurationInput label="Утримання кнопки" withAsterisk {...form.getInputProps('powerButtonHoldTimeSeconds')} />
                <DurationInput label="Таймер безпеки" withAsterisk {...form.getInputProps('safetyTimerSeconds')} />
                <DurationInput label="Таймер самоініціації" withAsterisk {...form.getInputProps('activatorSelfInitiationTimerSeconds')} />
                <DurationInput label="Затримка активації" withAsterisk {...form.getInputProps('activationDelaySeconds')} />
                <DurationInput label="Мінімальний час pre-arm" withAsterisk {...form.getInputProps('preArmMinDurationSeconds')} />
              </SimpleGrid>
            </>
          ) : (
            <>
              <Divider label="Таймери" labelPosition="left" />
              <SimpleGrid cols={{ base: 2, sm: 4 }}>
                <DurationInput label="Таймер безпеки" {...form.getInputProps('safetyTimerSeconds')} />
                <DurationInput label="Активація бойового" {...form.getInputProps('combatModeActivationTimeSeconds')} />
                <DurationInput label="Утримання кнопки" {...form.getInputProps('powerButtonHoldTimeSeconds')} />
                <DurationInput label="Самоліквідація" {...form.getInputProps('selfDestructionTimeSeconds')} />
              </SimpleGrid>
              <Group gap="xl">
                <Switch label="Роззброєння скидає самоініціацію" disabled={!combat} {...form.getInputProps('disarmResetsSelfInitiation', { type: 'checkbox' })} />
                <Switch label="Втрата сигналу скидає самоініціацію" disabled={!combat} {...form.getInputProps('signalLostResetsSelfInitiation', { type: 'checkbox' })} />
              </Group>
              <Divider label="Інерційне спрацювання" labelPosition="left" />
              <Group gap="xl" align="flex-end">
                <Switch label="Увімкнено" {...form.getInputProps('inertialActivationEnabled', { type: 'checkbox' })} />
                <Switch label="Фільтр високих частот" disabled={!inertial} {...form.getInputProps('highPassFilterEnabled', { type: 'checkbox' })} />
                <NumberInput label="Чутливість, G" min={0} step={0.1} decimalScale={2} w={160} disabled={!inertial} {...form.getInputProps('inertialActivationSensitivityG')} />
              </Group>
            </>
          )}

          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            {/* Until the board type has loaded, its profile is not known either, and saving would drop the FCAT2 parameters. */}
            <Button type="submit" loading={save.pending} disabled={Boolean(values.boardTypeId) && !selectedBoardType}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
