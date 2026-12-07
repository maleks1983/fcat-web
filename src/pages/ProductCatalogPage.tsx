import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Group,
  Image,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconDownload,
  IconFileDescription,
  IconFileText,
  IconPlus,
  IconSearch,
  IconTemplate,
} from '@tabler/icons-react';
import { firmwareApi, keys, productsApi } from '../api/endpoints';
import type { Firmware, Product } from '../api/types';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { matchesSearch } from '../lib/format';
import { notifyError } from '../lib/notify';
import { ProductForm } from './admin/ProductsSection';

const isImage = (url: string | null) => Boolean(url && /\.(png|jpe?g|webp|gif|svg)$/i.test(url));

export default function ProductCatalogPage() {
  const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
  const firmware = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);

  const byId = useMemo(() => new Map((firmware.data ?? []).map((fw) => [fw.id, fw])), [firmware.data]);
  const list = useMemo(
    () =>
      (products.data ?? [])
        .filter((p) => matchesSearch(search, p.name, p.description, p.firmwareName, p.c0FirmwareName, p.g0FirmwareName))
        .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true })),
    [products.data, search],
  );

  return (
    <Stack gap="lg">
      <PageHeader
        title="Каталог продуктів"
        description="Продукти, їхні прошивки, корпуси та документи"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
            Додати продукт
          </Button>
        }
      />
      <TextInput
        leftSection={<IconSearch size={16} />}
        placeholder="Пошук продукту або прошивки"
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        maw={420}
      />
      {products.isLoading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={220} radius="lg" />
          ))}
        </SimpleGrid>
      ) : list.length === 0 ? (
        <EmptyState icon={<IconSearch size={28} color="var(--mantine-color-dimmed)" />} text="Продуктів не знайдено" />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {list.map((product) => (
            <ProductCard key={product.id} product={product} firmware={byId} />
          ))}
        </SimpleGrid>
      )}
      {adding && <ProductForm product={null} onClose={() => setAdding(false)} />}
    </Stack>
  );
}

function ProductCard({ product, firmware }: { product: Product; firmware: Map<number, Firmware> }) {
  const linked = [
    { label: 'Основна', id: product.firmwareId },
    { label: 'C0', id: product.c0FirmwareId },
    { label: 'G0', id: product.g0FirmwareId },
  ]
    .filter((item, index, all) => item.id && all.findIndex((other) => other.id === item.id) === index)
    .map((item) => ({ ...item, fw: firmware.get(item.id!) }))
    .filter((item) => item.fw);

  return (
    <Card withBorder radius="lg" padding="md">
      {isImage(product.caseViewUrl) && (
        <Card.Section mb="sm">
          <Image src={product.caseViewUrl!} h={150} fit="contain" bg="var(--mantine-color-default-hover)" alt="" />
        </Card.Section>
      )}
      <Stack gap="xs" h="100%">
        <Text fw={700} lh={1.3}>
          {product.name}
        </Text>
        {product.description && (
          <Text size="sm" c="dimmed" lineClamp={3}>
            {product.description}
          </Text>
        )}
        {product.operations.length > 0 && (
          <Group gap={4}>
            {product.operations.map((op) => (
              <Badge key={op.id} size="sm" variant="default" tt="none">
                {op.name}
              </Badge>
            ))}
          </Group>
        )}
        <div style={{ flex: 1 }} />
        {linked.map(({ label, fw }) => (
          <Button
            key={fw!.id}
            variant="light"
            size="sm"
            justify="space-between"
            rightSection={<IconDownload size={16} />}
            onClick={() => firmwareApi.download(fw!).catch((error) => notifyError(error, 'Не вдалося завантажити'))}
          >
            <Text span size="sm" truncate>
              {label}: {fw!.name}
            </Text>
          </Button>
        ))}
        <Group gap="xs">
          {product.caseTemplateUrl && (
            <Button component="a" href={product.caseTemplateUrl} download size="xs" variant="default" leftSection={<IconTemplate size={14} />}>
              Шаблон корпусу
            </Button>
          )}
          {product.passportFileUrl && (
            <Button component="a" href={product.passportFileUrl} target="_blank" size="xs" variant="default" leftSection={<IconFileText size={14} />}>
              Паспорт
            </Button>
          )}
          {product.instructionFileUrl && (
            <Button component="a" href={product.instructionFileUrl} target="_blank" size="xs" variant="default" leftSection={<IconFileDescription size={14} />}>
              Інструкція
            </Button>
          )}
        </Group>
      </Stack>
    </Card>
  );
}
