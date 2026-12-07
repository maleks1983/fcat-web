import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  MultiSelect,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconPlus } from '@tabler/icons-react';
import { boardTypesApi, firmwareApi, keys, operationsApi, productsApi } from '../../api/endpoints';
import type { Firmware, Product, ProductSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { FileUrlInput } from '../../components/FileUrlInput';
import { useAction, useDelete } from '../../lib/mutations';

function toSave(product: Product): ProductSave {
  return {
    name: product.name,
    description: product.description,
    firmwareId: product.firmwareId,
    caseViewUrl: product.caseViewUrl,
    caseTemplateUrl: product.caseTemplateUrl,
    passportIncluded: Boolean(product.passportIncluded),
    passportFileUrl: product.passportFileUrl,
    instructionIncluded: Boolean(product.instructionIncluded),
    instructionFileUrl: product.instructionFileUrl,
    operationIds: product.operations.map((op) => op.id),
    c0FirmwareId: product.c0FirmwareId,
    g0FirmwareId: product.g0FirmwareId,
    boardTypeId: product.boardTypeId,
  };
}

/** Firmware options; with mcu, only firmware for that microcontroller (or with none set). */
function firmwareOptions(firmware: Firmware[] | undefined, mcu?: 'C011' | 'G030') {
  return (firmware ?? [])
    .filter((item) => !mcu || !item.mcuType || item.mcuType === mcu)
    .map((item) => ({ value: String(item.id), label: item.name }));
}

const idOrNull = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value));

/** Choices for the product fields, shared by the table cells and the form. */
function useProductOptions() {
  const firmware = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
  const operations = useQuery({ queryKey: keys.operations, queryFn: () => operationsApi.list() });
  const boardTypes = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
  const boardTypeOptions = useMemo(
    () => (boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name })),
    [boardTypes.data],
  );

  const allFirmware = useMemo(() => firmwareOptions(firmware.data), [firmware.data]);
  const c0Firmware = useMemo(() => firmwareOptions(firmware.data, 'C011'), [firmware.data]);
  const g0Firmware = useMemo(() => firmwareOptions(firmware.data, 'G030'), [firmware.data]);
  const operationOptions = useMemo(
    () =>
      (operations.data ?? [])
        .filter((op) => op.active !== false)
        .map((op) => ({ value: String(op.id), label: `${op.number ?? ''} ${op.name}`.trim() })),
    [operations.data],
  );

  return { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions };
}

export function ProductsSection() {
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions } = useProductOptions();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: number; dto: ProductSave }) => productsApi.update(id, dto),
    { invalidate: [keys.products], success: 'Збережено' },
  );
  const remove = useDelete(productsApi.remove, { invalidate: [keys.products], what: 'продукт' });

  const columns: Column<Product>[] = [
    { key: 'name', label: 'Назва', editor: { type: 'text' } },
    {
      key: 'boardTypeId',
      label: 'Тип плати',
      value: (p) => (p.boardTypeId ? String(p.boardTypeId) : null),
      render: (p) => p.boardTypeName || <Text c="dimmed" span>—</Text>,
      editor: { type: 'select', options: boardTypeOptions, clearable: true },
    },
    {
      key: 'firmwareId',
      label: 'Прошивка',
      value: (p) => (p.firmwareId ? String(p.firmwareId) : null),
      render: (p) => p.firmwareName || <Text c="dimmed" span>—</Text>,
      editor: { type: 'select', options: allFirmware, clearable: true },
    },
    {
      key: 'c0FirmwareId',
      label: 'Прошивка C0',
      value: (p) => (p.c0FirmwareId ? String(p.c0FirmwareId) : null),
      render: (p) => p.c0FirmwareName || <Text c="dimmed" span>—</Text>,
      editor: { type: 'select', options: c0Firmware, clearable: true },
      hideOnMobile: true,
    },
    {
      key: 'g0FirmwareId',
      label: 'Прошивка G0',
      value: (p) => (p.g0FirmwareId ? String(p.g0FirmwareId) : null),
      render: (p) => p.g0FirmwareName || <Text c="dimmed" span>—</Text>,
      editor: { type: 'select', options: g0Firmware, clearable: true },
      hideOnMobile: true,
    },
    {
      key: 'operationIds',
      label: 'Операції',
      sortable: false,
      value: (p) => p.operations.map((op) => String(op.id)),
      render: (p) =>
        p.operations.length ? (
          <Group gap={4}>
            {p.operations.map((op) => (
              <Badge key={op.id} variant="default" tt="none" size="sm">
                {op.name}
              </Badge>
            ))}
          </Group>
        ) : (
          <Text c="dimmed" span>
            —
          </Text>
        ),
      editor: { type: 'multiselect', options: operationOptions },
    },
    { key: 'passportIncluded', label: 'Паспорт', editor: { type: 'boolean' } },
    { key: 'instructionIncluded', label: 'Інструкція', editor: { type: 'boolean' } },
    {
      key: 'description',
      label: 'Опис',
      editor: { type: 'textarea' },
      render: (p) => (
        <Text size="sm" lineClamp={2} maw={320}>
          {p.description || '—'}
        </Text>
      ),
      hideOnMobile: true,
    },
  ];

  const saveCell = (product: Product, key: string, value: unknown) => {
    const dto = toSave(product);
    if (key === 'operationIds') dto.operationIds = (value as string[]).map(Number);
    else if (key === 'firmwareId' || key === 'c0FirmwareId' || key === 'g0FirmwareId' || key === 'boardTypeId') {
      dto[key] = idOrNull(value);
    } else (dto as unknown as Record<string, unknown>)[key] = value;
    return update.run({ id: product.id, dto }).then(() => undefined);
  };

  return (
    <>
      <DataTable
        rows={products.data}
        loading={products.isLoading}
        error={products.error}
        columns={columns}
        rowKey={(p) => p.id}
        initialSort={{ key: 'name', direction: 'asc' }}
        searchPlaceholder="Пошук продукту"
        onCellSave={saveCell}
        rowActions={(p) => (
          <RowActions onEdit={() => setEditing(p)} onDelete={() => remove(p.id, p.name)} />
        )}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Додати продукт
          </Button>
        }
      />
      {editing && (
        <ProductForm product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

interface FormValues {
  name: string;
  description: string;
  firmwareId: string | null;
  c0FirmwareId: string | null;
  g0FirmwareId: string | null;
  operationIds: string[];
  boardTypeId: string | null;
  passportIncluded: boolean;
  passportFileUrl: string | null;
  instructionIncluded: boolean;
  instructionFileUrl: string | null;
  caseViewUrl: string | null;
  caseTemplateUrl: string | null;
}

export function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { allFirmware, c0Firmware, g0Firmware, operationOptions, boardTypeOptions } = useProductOptions();
  const isPhone = useMediaQuery('(max-width: 36em)');
  const save = useAction(
    (dto: ProductSave) => (product ? productsApi.update(product.id, dto) : productsApi.create(dto)),
    { invalidate: [keys.products], success: 'Продукт збережено' },
  );

  const form = useForm<FormValues>({
    initialValues: {
      name: product?.name ?? '',
      description: product?.description ?? '',
      firmwareId: product?.firmwareId ? String(product.firmwareId) : null,
      c0FirmwareId: product?.c0FirmwareId ? String(product.c0FirmwareId) : null,
      g0FirmwareId: product?.g0FirmwareId ? String(product.g0FirmwareId) : null,
      operationIds: product?.operations.map((op) => String(op.id)) ?? [],
      boardTypeId: product?.boardTypeId ? String(product.boardTypeId) : null,
      passportIncluded: Boolean(product?.passportIncluded),
      passportFileUrl: product?.passportFileUrl ?? null,
      instructionIncluded: Boolean(product?.instructionIncluded),
      instructionFileUrl: product?.instructionFileUrl ?? null,
      caseViewUrl: product?.caseViewUrl ?? null,
      caseTemplateUrl: product?.caseTemplateUrl ?? null,
    },
    validate: { name: (value) => (value.trim() ? null : 'Вкажіть назву') },
  });

  const submit = form.onSubmit(async (values) => {
    try {
      await save.run({
        ...values,
        description: values.description || null,
        firmwareId: idOrNull(values.firmwareId),
        c0FirmwareId: idOrNull(values.c0FirmwareId),
        g0FirmwareId: idOrNull(values.g0FirmwareId),
        operationIds: values.operationIds.map(Number),
        boardTypeId: idOrNull(values.boardTypeId),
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
      title={product ? 'Редагування продукту' : 'Новий продукт'}
      size="xl"
      fullScreen={isPhone}
    >
      <form onSubmit={submit}>
        <Stack>
          <TextInput label="Назва" withAsterisk {...form.getInputProps('name')} />
          <Textarea label="Опис" autosize minRows={2} maxRows={8} {...form.getInputProps('description')} />
          <Select
            label="Тип плати"
            description="Від типу залежать норми часу операцій. Порожньо — береться з прошивки."
            data={boardTypeOptions}
            clearable
            {...form.getInputProps('boardTypeId')}
          />

          <Divider label="Прошивки" labelPosition="left" />
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <Select label="Основна" data={allFirmware} clearable searchable {...form.getInputProps('firmwareId')} />
            <Select label="Для C0 (C011)" data={c0Firmware} clearable searchable {...form.getInputProps('c0FirmwareId')} />
            <Select label="Для G0 (G030)" data={g0Firmware} clearable searchable {...form.getInputProps('g0FirmwareId')} />
          </SimpleGrid>

          <MultiSelect
            label="Операції"
            description="Що робиться з цим продуктом"
            data={operationOptions}
            searchable
            {...form.getInputProps('operationIds')}
          />

          <Divider label="Документи та корпус" labelPosition="left" />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Stack gap="xs">
              <Switch label="Є паспорт" {...form.getInputProps('passportIncluded', { type: 'checkbox' })} />
              <FileUrlInput
                label="Файл паспорта"
                value={form.values.passportFileUrl}
                onChange={(url) => form.setFieldValue('passportFileUrl', url)}
                upload={productsApi.uploadFile}
              />
            </Stack>
            <Stack gap="xs">
              <Switch label="Є інструкція" {...form.getInputProps('instructionIncluded', { type: 'checkbox' })} />
              <FileUrlInput
                label="Файл інструкції"
                value={form.values.instructionFileUrl}
                onChange={(url) => form.setFieldValue('instructionFileUrl', url)}
                upload={productsApi.uploadFile}
              />
            </Stack>
            <FileUrlInput
              label="Вигляд корпусу"
              value={form.values.caseViewUrl}
              onChange={(url) => form.setFieldValue('caseViewUrl', url)}
              upload={productsApi.uploadFile}
              accept="image/*,.pdf"
            />
            <FileUrlInput
              label="Шаблон корпусу"
              value={form.values.caseTemplateUrl}
              onChange={(url) => form.setFieldValue('caseTemplateUrl', url)}
              upload={productsApi.uploadFile}
            />
          </SimpleGrid>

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
