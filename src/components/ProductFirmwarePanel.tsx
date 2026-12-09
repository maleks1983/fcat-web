import { useQuery } from '@tanstack/react-query';
import { Badge, Card, Group, Image, Stack, Table, Text } from '@mantine/core';
import { firmwareApi, keys } from '../api/endpoints';
import type { Firmware, Product } from '../api/types';
import { formatTimer } from '../lib/format';
import { MCU_LABELS, WORK_MODE_LABELS } from '../lib/labels';

const isImage = (url: string | null) => Boolean(url && /\.(png|jpe?g|webp|gif|svg)$/i.test(url));

const yesNo = (value: boolean | null) => (value == null ? null : value ? 'так' : 'ні');
const timer = (value: number | null) => (value == null ? null : formatTimer(value));

/** The firmware's settings worth checking before starting work, as label/value rows. */
function firmwareRows(fw: Firmware): [string, string][] {
  const rows: [string, string | null][] = [
    ['Режим роботи', fw.workMode ? WORK_MODE_LABELS[fw.workMode] : null],
    ['Таймер безпеки', timer(fw.safetyTimerSeconds)],
    ['Активація бойового режиму', timer(fw.combatModeActivationTimeSeconds)],
    ['Утримання кнопки', timer(fw.powerButtonHoldTimeSeconds)],
    ['Самоліквідація', timer(fw.selfDestructionTimeSeconds)],
    ['Інерційна активація', yesNo(fw.inertialActivationEnabled)],
    ['Чутливість', fw.inertialActivationSensitivityG != null ? `${fw.inertialActivationSensitivityG} G` : null],
    ['ФВЧ', yesNo(fw.highPassFilterEnabled)],
    ['Знешкодження скидає самоініціацію', yesNo(fw.disarmResetsSelfInitiation)],
    ['Втрата сигналу скидає самоініціацію', yesNo(fw.signalLostResetsSelfInitiation)],
    ['Лише розширений режим', yesNo(fw.extendedModeOnly)],
    ['Акселерометр', yesNo(fw.accelerometerEnabled)],
    ['Без самоініціації', yesNo(fw.noSelfInitiation)],
    ['Зовнішній перемикач', yesNo(fw.useExternalSwitch)],
    [
      'Поріг удару',
      fw.impactActivationThresholdMilliG != null ? `${fw.impactActivationThresholdMilliG / 1000} G` : null,
    ],
    ['Таймер самоініціації', timer(fw.activatorSelfInitiationTimerSeconds)],
    ['Затримка активації', timer(fw.activationDelaySeconds)],
    ['Мін. час до взведення', timer(fw.preArmMinDurationSeconds)],
    ['Контроль втрати сигналу', yesNo(fw.signalLastSeenTimeoutEnabled)],
  ];
  return rows.filter((row): row is [string, string] => row[1] != null);
}

/**
 * What the chosen product is: its picture, board type and the settings of its firmware.
 * Shown beside the task forms so the admin sees what the boards will be flashed with.
 */
export function ProductFirmwarePanel({ product }: { product: Product }) {
  const firmware = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list, staleTime: 60_000 });
  const byId = new Map((firmware.data ?? []).map((fw) => [fw.id, fw]));
  const linked = [
    { label: 'C0', id: product.c0FirmwareId },
    { label: 'G0', id: product.g0FirmwareId },
    { label: 'Прошивка', id: product.firmwareId },
  ]
    .filter((item, index, all) => item.id && all.findIndex((other) => other.id === item.id) === index)
    .map((item) => ({ ...item, fw: byId.get(item.id!) }));

  return (
    <Card withBorder radius="lg" padding="sm" h="100%">
      <Stack gap="sm">
        {isImage(product.caseViewUrl) && (
          <Image src={product.caseViewUrl!} h={120} fit="contain" radius="md" alt="" />
        )}
        <Stack gap={2}>
          <Text fw={700} lh={1.3}>
            {product.name}
          </Text>
          {product.boardTypeName && (
            <Text size="sm" c="dimmed">
              Тип плати: {product.boardTypeName}
            </Text>
          )}
          {product.description && (
            <Text size="sm" c="dimmed" lineClamp={3}>
              {product.description}
            </Text>
          )}
        </Stack>
        {linked.length === 0 && (
          <Text size="sm" c="dimmed">
            У продукту не вказано прошивки
          </Text>
        )}
        {linked.map(({ label, id, fw }) => (
          <Stack key={id} gap={4}>
            <Group gap={6} wrap="nowrap">
              <Badge variant="light" tt="none" style={{ flex: 'none' }}>
                {fw?.mcuType ? MCU_LABELS[fw.mcuType] : label}
              </Badge>
              <Text size="sm" fw={600} lineClamp={2}>
                {fw?.name ?? (firmware.isLoading ? 'Завантаження…' : `Прошивка №${id} (немає в бібліотеці)`)}
              </Text>
            </Group>
            {fw && (
              <Table verticalSpacing={2} horizontalSpacing={6} fz="xs">
                <Table.Tbody>
                  {firmwareRows(fw).map(([name, value]) => (
                    <Table.Tr key={name}>
                      <Table.Td c="dimmed">{name}</Table.Td>
                      <Table.Td fw={600} ta="right">
                        {value}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}
