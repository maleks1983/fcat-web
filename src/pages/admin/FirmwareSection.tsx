import { useState } from 'react';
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
import { IconDownload, IconFileUpload, IconPlus } from '@tabler/icons-react';
import { boardTypesApi, firmwareApi, keys } from '../../api/endpoints';
import type { Firmware, FirmwareSave, McuType, WorkMode } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { DurationInput } from '../../components/DurationInput';
import { formatTimer } from '../../lib/format';
import { MCU_LABELS, WORK_MODE_LABELS, toOptions } from '../../lib/labels';
import { useAction, useDelete } from '../../lib/mutations';
import { notifyError } from '../../lib/notify';

const MCU_OPTIONS = toOptions(MCU_LABELS);
const MODE_OPTIONS = toOptions(WORK_MODE_LABELS);

/** The backend replaces every field on update: always send the whole record. */
function toSave(fw: Firmware): FirmwareSave {
  const { id: _id, fileName: _file, dataChecksumSha256: _sum, ...rest } = fw;
  return rest;
}

export function FirmwareSection() {
  const query = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
  const [editing, setEditing] = useState<Firmware | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: number; dto: FirmwareSave }) => firmwareApi.update(id, dto),
    { invalidate: [keys.firmware, keys.products], success: 'Збережено' },
  );
  const remove = useDelete(firmwareApi.remove, {
    invalidate: [keys.firmware, keys.products],
    what: 'прошивку',
  });

  const columns: Column<Firmware>[] = [
    { key: 'name', label: 'Назва', editor: { type: 'text' } },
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
        rows={query.data}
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
          <RowActions onEdit={() => setEditing(fw)} onDelete={() => remove(fw.id, fw.name)}>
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
          </RowActions>
        )}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Додати прошивку
          </Button>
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
      boardTypeId: firmware?.boardTypeId ? String(firmware.boardTypeId) : null,
    },
    validate: {
      file: (value) => (!firmware && !value ? 'Оберіть файл прошивки' : null),
    },
  });

  const values = form.values;
  const combat = values.combatModeActivationTimeSeconds !== '';
  const inertial = values.inertialActivationEnabled;

  const submit = form.onSubmit(async (v) => {
    try {
      await save.run({
        file: v.file,
        name: v.name.trim(),
        description: v.description || null,
        mcuType: v.mcuType,
        workMode: v.workMode,
        safetyTimerSeconds: num(v.safetyTimerSeconds),
        combatModeActivationTimeSeconds: num(v.combatModeActivationTimeSeconds),
        powerButtonHoldTimeSeconds: num(v.powerButtonHoldTimeSeconds),
        selfDestructionTimeSeconds: num(v.selfDestructionTimeSeconds),
        inertialActivationEnabled: v.inertialActivationEnabled,
        highPassFilterEnabled: v.inertialActivationEnabled && v.highPassFilterEnabled,
        inertialActivationSensitivityG: v.inertialActivationEnabled ? num(v.inertialActivationSensitivityG) : null,
        disarmResetsSelfInitiation: combat && v.disarmResetsSelfInitiation,
        signalLostResetsSelfInitiation: combat && v.signalLostResetsSelfInitiation,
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
          <FileInput
            label={firmware ? 'Замінити файл' : 'Файл прошивки'}
            withAsterisk={!firmware}
            placeholder={firmware?.fileName ?? 'Оберіть .hex файл'}
            leftSection={<IconFileUpload size={16} />}
            accept=".hex,.bin"
            clearable
            {...form.getInputProps('file')}
          />
          {firmware?.dataChecksumSha256 && (
            <Text size="xs" c="dimmed">
              SHA-256: <Code>{firmware.dataChecksumSha256}</Code>
            </Text>
          )}
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <TextInput
              label="Назва"
              placeholder="Порожня — з назви файлу"
              {...form.getInputProps('name')}
            />
            <Select label="Мікроконтролер" data={MCU_OPTIONS} clearable {...form.getInputProps('mcuType')} />
            <Select label="Тип плати" data={(boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name }))} clearable searchable {...form.getInputProps('boardTypeId')} />
            <Select label="Режим роботи" data={MODE_OPTIONS} clearable {...form.getInputProps('workMode')} />
          </SimpleGrid>
          <Textarea label="Опис" autosize minRows={2} {...form.getInputProps('description')} />

          <Divider label="Таймери" labelPosition="left" />
          <SimpleGrid cols={{ base: 2, sm: 4 }}>
            <DurationInput label="Таймер безпеки" {...form.getInputProps('safetyTimerSeconds')} />
            <DurationInput
              label="Активація бойового"
              {...form.getInputProps('combatModeActivationTimeSeconds')}
            />
            <DurationInput label="Утримання кнопки" {...form.getInputProps('powerButtonHoldTimeSeconds')} />
            <DurationInput label="Самоліквідація" {...form.getInputProps('selfDestructionTimeSeconds')} />
          </SimpleGrid>
          <Group gap="xl">
            <Switch
              label="Роззброєння скидає самоініціацію"
              disabled={!combat}
              {...form.getInputProps('disarmResetsSelfInitiation', { type: 'checkbox' })}
            />
            <Switch
              label="Втрата сигналу скидає самоініціацію"
              disabled={!combat}
              {...form.getInputProps('signalLostResetsSelfInitiation', { type: 'checkbox' })}
            />
          </Group>

          <Divider label="Інерційне спрацювання" labelPosition="left" />
          <Group gap="xl" align="flex-end">
            <Switch label="Увімкнено" {...form.getInputProps('inertialActivationEnabled', { type: 'checkbox' })} />
            <Switch
              label="Фільтр високих частот"
              disabled={!inertial}
              {...form.getInputProps('highPassFilterEnabled', { type: 'checkbox' })}
            />
            <NumberInput
              label="Чутливість, G"
              min={0}
              step={0.1}
              decimalScale={2}
              w={160}
              disabled={!inertial}
              {...form.getInputProps('inertialActivationSensitivityG')}
            />
          </Group>

          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
