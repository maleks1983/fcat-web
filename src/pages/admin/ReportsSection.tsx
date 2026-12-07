import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Loader, Modal, Progress, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { IconFileSpreadsheet, IconRefresh } from '@tabler/icons-react';
import { boardsApi, journalApi, keys, ordersApi } from '../../api/endpoints';
import { formatNumber } from '../../lib/format';
import { notifyError, notifySuccess } from '../../lib/notify';

export function ReportsSection() {
  const monthly = useQuery({
    queryKey: [...keys.orders, 'monthly-product-quantities'],
    queryFn: ordersApi.monthlyProductQuantities,
  });
  const [exporting, setExporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [product, setProduct] = useState<string | null>(null);

  const rows = [...(monthly.data ?? [])].sort((a, b) => b.quantity - a.quantity);
  const max = Math.max(1, ...rows.map((row) => row.quantity));
  const total = rows.reduce((sum, row) => sum + row.quantity, 0);

  return (
    <>
    {product && <ProductOrders product={product} onClose={() => setProduct(null)} />}
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
      <Card withBorder padding="lg">
        <Stack gap="xs" mb="md">
          <Title order={4}>Продукти за місяць</Title>
          <Text size="sm" c="dimmed">
            Кількість у замовленнях поточного місяця. Усього: {formatNumber(total)} шт
          </Text>
        </Stack>
        {rows.length === 0 ? (
          <Text c="dimmed" size="sm">
            {monthly.isLoading ? 'Завантаження…' : 'Даних немає'}
          </Text>
        ) : (
          <Table verticalSpacing={6}>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr
                  key={row.productName}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setProduct(row.productName)}
                  title="Показати замовлення"
                >
                  <Table.Td w="45%">
                    <Text size="sm" lineClamp={1} c="brand" td="underline">
                      {row.productName}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Progress value={(row.quantity / max) * 100} size="lg" radius="xl" />
                  </Table.Td>
                  <Table.Td ta="right" w={70}>
                    <Text size="sm" fw={600}>
                      {formatNumber(row.quantity)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Stack gap="lg">
        <Card withBorder padding="lg">
          <Title order={4} mb={4}>
            Прошиті плати за місяць
          </Title>
          <Text size="sm" c="dimmed" mb="md">
            Таблиця Excel з усіма прошитими платами поточного місяця.
          </Text>
          <Group>
            <Button
              leftSection={<IconFileSpreadsheet size={18} />}
              loading={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await boardsApi.monthlyExportXlsx();
                } catch (error) {
                  notifyError(error, 'Не вдалося сформувати звіт');
                } finally {
                  setExporting(false);
                }
              }}
            >
              Завантажити .xlsx
            </Button>
          </Group>
        </Card>

        <Card withBorder padding="lg">
          <Title order={4} mb={4}>
            Журнал виконаної роботи
          </Title>
          <Text size="sm" c="dimmed" mb="md">
            Перерахувати журнал із виконаних завдань, якщо в ньому чогось бракує.
          </Text>
          <Button
            variant="light"
            leftSection={<IconRefresh size={18} />}
            loading={syncing}
            onClick={async () => {
              setSyncing(true);
              try {
                const result = await journalApi.sync();
                notifySuccess(`Журнал оновлено, записів: ${result?.saved ?? 0}`);
              } catch (error) {
                notifyError(error);
              } finally {
                setSyncing(false);
              }
            }}
          >
            Синхронізувати журнал
          </Button>
        </Card>
      </Stack>
    </SimpleGrid>
    </>
  );
}

/** The orders of this month that contain the product. */
function ProductOrders({ product, onClose }: { product: string; onClose: () => void }) {
  const orders = useQuery({
    queryKey: [...keys.orders, 'monthly-product-orders', product],
    queryFn: () => ordersApi.monthlyProductOrders(product),
  });
  const total = (orders.data ?? []).reduce((sum, order) => sum + Number(order.quantity), 0);

  return (
    <Modal opened onClose={onClose} title={`Замовлення: ${product}`} size="lg">
      {orders.isLoading ? (
        <Group justify="center" py="lg">
          <Loader />
        </Group>
      ) : orders.data?.length ? (
        <Table.ScrollContainer minWidth={0}>
          <Table highlightOnHover verticalSpacing="xs" className="fit-table" data-scroll>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Посилка</Table.Th>
                <Table.Th>Контрагент</Table.Th>
                <Table.Th>Телефон</Table.Th>
                <Table.Th ta="right">К-сть</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {orders.data.map((order, index) => (
                <Table.Tr key={`${order.trackingNumber}-${index}`}>
                  <Table.Td ff="monospace">{order.trackingNumber}</Table.Td>
                  <Table.Td>{order.counterparty ?? '—'}</Table.Td>
                  <Table.Td>{order.phone ?? '—'}</Table.Td>
                  <Table.Td ta="right" fw={600}>
                    {formatNumber(Number(order.quantity))}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr>
                <Table.Th colSpan={3}>Разом</Table.Th>
                <Table.Th ta="right">{formatNumber(total)}</Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </Table.ScrollContainer>
      ) : (
        <Text c="dimmed" size="sm">
          Замовлень не знайдено
        </Text>
      )}
    </Modal>
  );
}
