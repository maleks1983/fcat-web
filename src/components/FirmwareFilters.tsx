import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, SegmentedControl, Select } from '@mantine/core';
import { IconFilterOff } from '@tabler/icons-react';
import { boardTypesApi, keys, productsApi } from '../api/endpoints';
import type { Firmware } from '../api/types';

/** Board type filter value for firmware that has no board type. */
const NO_BOARD_TYPE = 'none';

/**
 * Filters of a firmware list: the product that uses it, its board type and MCU.
 * Returns the controls to show and a predicate for the list.
 */
export function useFirmwareFilters(): {
  controls: ReactNode;
  matches: (fw: Firmware) => boolean;
} {
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list, staleTime: 60_000 });
  const boardTypes = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list, staleTime: 60_000 });
  const [productId, setProductId] = useState<string | null>(null);
  const [boardTypeId, setBoardTypeId] = useState<string | null>(null);
  const [mcu, setMcu] = useState('all');

  // The firmware a product uses: its main one and the ones for each MCU.
  const productFirmware = useMemo(() => {
    const product = products.data?.find((item) => String(item.id) === productId);
    if (!product) return null;
    return new Set([product.firmwareId, product.c0FirmwareId, product.g0FirmwareId].filter((id) => id != null));
  }, [products.data, productId]);

  const productOptions = useMemo(
    () =>
      [...(products.data ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true }))
        .map((product) => ({ value: String(product.id), label: product.name })),
    [products.data],
  );
  const boardTypeOptions = useMemo(
    () => [
      ...(boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name })),
      { value: NO_BOARD_TYPE, label: 'Без типу плати' },
    ],
    [boardTypes.data],
  );

  const active = productId !== null || boardTypeId !== null || mcu !== 'all';

  const matches = (fw: Firmware) =>
    (!productFirmware || productFirmware.has(fw.id)) &&
    (boardTypeId === null ||
      (boardTypeId === NO_BOARD_TYPE ? fw.boardTypeId == null : String(fw.boardTypeId) === boardTypeId)) &&
    (mcu === 'all' || fw.mcuType === mcu);

  const controls = (
    <Group gap="sm" wrap="wrap">
      <Select
        placeholder="Продукт"
        data={productOptions}
        value={productId}
        onChange={setProductId}
        searchable
        clearable
        nothingFoundMessage="Не знайдено"
        w={200}
      />
      <Select
        placeholder="Тип плати"
        data={boardTypeOptions}
        value={boardTypeId}
        onChange={setBoardTypeId}
        clearable
        w={170}
      />
      <SegmentedControl
        value={mcu}
        onChange={setMcu}
        data={[
          { value: 'all', label: 'Усі МК' },
          { value: 'C011', label: 'C011' },
          { value: 'G030', label: 'G030' },
        ]}
      />
      {active && (
        <Button
          variant="subtle"
          color="gray"
          leftSection={<IconFilterOff size={16} />}
          onClick={() => {
            setProductId(null);
            setBoardTypeId(null);
            setMcu('all');
          }}
        >
          Скинути
        </Button>
      )}
    </Group>
  );

  return { controls, matches };
}
