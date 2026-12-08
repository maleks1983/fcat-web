import { Anchor, Badge, Text } from '@mantine/core';
import { Link } from 'react-router';
import type { AdminBoxReport, AdminRegistration, AdminReplacement, AdminRework } from '../../../api/types';
import type { Column } from '../../../components/DataTable';
import { formatDateTime } from '../../../lib/format';
import { MCU_OPTIONS, mcuType } from '../../../lib/labels';
import { RecordsSection } from './RecordsSection';
import { useFlasherOptions } from './useFlasherOptions';

/** C011 or G030; the text the station wrote, when it is something else, stays visible on hover. */
const mcu = (value: string | null | undefined) => {
  const type = mcuType(value);
  if (!type) return dimmed(value || null);
  return (
    <Badge variant="light" color={type === 'C011' ? 'grape' : 'indigo'} tt="none" title={value ?? undefined}>
      {type}
    </Badge>
  );
};

const mono = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === '' ? (
    <Text span c="dimmed" size="sm">
      —
    </Text>
  ) : (
    <Text span size="sm" ff="monospace">
      {value}
    </Text>
  );

const dimmed = (value: string | null | undefined) =>
  value ? (
    value
  ) : (
    <Text span c="dimmed" size="sm">
      —
    </Text>
  );

function createdAt<T extends { createdAt: string }>(): Column<T> {
  return {
    key: 'createdAt',
    label: 'Час',
    render: (row) => formatDateTime(row.createdAt),
    editor: { type: 'datetime' },
    searchable: false,
  };
}

function worker<T extends { flasherId: number | null; worker: string | null }>(options: { value: string; label: string }[]): Column<T> {
  return {
    key: 'flasherId',
    label: 'Хто',
    value: (row) => (row.flasherId == null ? null : String(row.flasherId)),
    render: (row) => dimmed(row.worker ?? (row.flasherId != null ? `№${row.flasherId}` : null)),
    editor: { type: 'select', options },
  };
}

export function RegistrationsSection() {
  const workers = useFlasherOptions();
  const columns: Column<AdminRegistration>[] = [
    createdAt(),
    {
      key: 'serialNumber',
      label: 'Серійний номер',
      render: (row) => mono(row.serialNumber),
      editor: { type: 'text' },
    },
    { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
    { key: 'mcuName', label: 'MCU', value: (row) => mcuType(row.mcuName), render: (row) => mcu(row.mcuName), editor: { type: 'select', options: MCU_OPTIONS }, hideOnMobile: true },
    { key: 'mcuId', label: 'MCU ID', render: (row) => mono(row.mcuId), editor: { type: 'text' }, hideOnMobile: true, hidden: true },
    {
      key: 'registrationType',
      label: 'Тип',
      render: (row) => (row.registrationType === 'REWORK' ? 'Переробка' : 'Нова'),
      editor: {
        type: 'select',
        options: [
          { value: 'PRODUCTION', label: 'Нова' },
          { value: 'REWORK', label: 'Переробка' },
        ],
      },
      hideOnMobile: true,
    },
    { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' } },
    worker(workers),
    {
      key: 'orderRequestId',
      label: 'Замовлення',
      render: (row) =>
        row.orderRequestId ? (
          <Anchor component={Link} to={`/orders?open=${row.orderRequestId}`} size="sm">
            №{row.orderRequestId}
            {row.trackingNumberIn && (
              <Text span c="dimmed" size="xs">
                {' '}
                · ТТН {row.trackingNumberIn}
              </Text>
            )}
          </Anchor>
        ) : (
          dimmed(null)
        ),
      value: (row) => row.orderRequestId,
      hideOnMobile: true,
    },
  ];
  return (
    <RecordsSection<AdminRegistration>
      kind="registrations"
      what="запис прошивки"
      columns={columns}
      label={(row) => row.serialNumber}
      searchPlaceholder="Серійний номер, прошивка, станція"
    />
  );
}

export function BoxReportsSection() {
  const workers = useFlasherOptions();
  const columns: Column<AdminBoxReport>[] = [
    createdAt(),
    {
      key: 'boxNumber',
      label: 'Коробка',
      render: (row) => (
        <Anchor component={Link} to={`/box/${row.boxNumber}`} size="sm" fw={600}>
          №{row.boxNumber}
        </Anchor>
      ),
      editor: { type: 'number', min: 1 },
    },
    { key: 'quantity', label: 'Плат', editor: { type: 'number', min: 1 }, align: 'right' },
    {
      key: 'serialNumbersText',
      label: 'Діапазон',
      render: (row) => (
        <Text size="sm" ff="monospace" lineClamp={2} maw={320} c={row.serialNumbersText ? undefined : 'dimmed'}>
          {row.serialNumbersText || '—'}
        </Text>
      ),
      // Ranges and single numbers: "D0000001-D0000050, D0000099"; the count follows.
      editor: { type: 'textarea' },
    },
    { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
    {
      key: 'datePlanId',
      label: 'Завдання',
      render: (row) => (row.datePlanId ? `№${row.datePlanId}` : dimmed(null)),
      value: (row) => row.datePlanId,
      editor: { type: 'number', min: 1 },
      hideOnMobile: true,
    },
    worker(workers),
  ];
  return (
    <RecordsSection<AdminBoxReport>
      kind="box-reports"
      what="коробку"
      columns={columns}
      label={(row) => `Коробка №${row.boxNumber}`}
      searchPlaceholder="Номер коробки, серійний номер, прошивка, завдання"
    />
  );
}

export function ReplacementsSection() {
  const workers = useFlasherOptions();
  const columns: Column<AdminReplacement>[] = [
    createdAt(),
    { key: 'oldSerial', label: 'Стара плата', render: (row) => mono(row.oldSerial), editor: { type: 'text' } },
    { key: 'newSerial', label: 'Нова плата', render: (row) => mono(row.newSerial), editor: { type: 'text' } },
    { key: 'oldMcuId', label: 'MCU було', render: (row) => mono(row.oldMcuId), editor: { type: 'text' }, hideOnMobile: true },
    { key: 'newMcuId', label: 'MCU стало', render: (row) => mono(row.newMcuId), editor: { type: 'text' }, hideOnMobile: true },
    { key: 'boxNumber', label: 'Коробка', editor: { type: 'number', min: 1 } },
    { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' }, hideOnMobile: true },
    worker(workers),
  ];
  return (
    <RecordsSection<AdminReplacement>
      kind="replacements"
      what="заміну"
      columns={columns}
      label={(row) => `${row.oldSerial} → ${row.newSerial}`}
      searchPlaceholder="Серійний номер, станція"
    />
  );
}

export function ReworksSection() {
  const workers = useFlasherOptions();
  const columns: Column<AdminRework>[] = [
    createdAt(),
    { key: 'serialNumber', label: 'Серійний номер', render: (row) => mono(row.serialNumber), editor: { type: 'text' } },
    { key: 'firmwareName', label: 'Прошивка', render: (row) => dimmed(row.firmwareName), editor: { type: 'text' } },
    { key: 'mcuName', label: 'MCU', value: (row) => mcuType(row.mcuName), render: (row) => mcu(row.mcuName), editor: { type: 'select', options: MCU_OPTIONS }, hideOnMobile: true },
    { key: 'stationName', label: 'Станція', render: (row) => dimmed(row.stationName), editor: { type: 'text' } },
    worker(workers),
    {
      key: 'trackingNumberIn',
      label: 'Замовлення',
      render: (row) => (row.trackingNumberIn ? mono(`№${row.trackingNumberIn}`) : dimmed(null)),
      hideOnMobile: true,
    },
  ];
  return (
    <RecordsSection<AdminRework>
      kind="reworks"
      what="запис переробки"
      columns={columns}
      label={(row) => row.serialNumber}
      searchPlaceholder="Серійний номер, прошивка, станція"
    />
  );
}
