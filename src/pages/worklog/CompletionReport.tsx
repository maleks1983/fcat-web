import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconClock } from "@tabler/icons-react";
import type { WorkerCompletion } from "../../api/types";
import { EmptyState } from "../../components/Section";
import { formatDuration, formatNumber } from "../../lib/format";

const WORKER_CARDS = 12;

type Totals = { quantity: number; seconds: number };

function add(map: Map<string, Totals>, key: string, row: WorkerCompletion) {
  const item = map.get(key) ?? { quantity: 0, seconds: 0 };
  item.quantity += Number(row.quantity);
  item.seconds += Number(row.normativeSeconds);
  map.set(key, item);
}

function byName<V>(map: Map<string, V>): [string, V][] {
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "uk"));
}

/** One period: totals per operation, then a card per worker. */
export function Report({
  title,
  rows,
  loading,
  worker,
  worked,
  onWorker,
  aside,
}: {
  title: string;
  rows: WorkerCompletion[] | undefined;
  loading: boolean;
  worker: string | null;
  worked: Map<string, number>;
  onWorker: (name: string) => void;
  /** Shown to the right of the title. */
  aside?: ReactNode;
}) {
  const [showAll, setShowAll] = useState(false);

  const { operations, workers } = useMemo(() => {
    const operations = new Map<string, Totals>();
    const workers = new Map<string, Map<string, Totals>>();
    for (const row of rows ?? []) {
      if (worker && row.worker !== worker) continue;
      add(operations, row.operationStatus, row);
      if (!workers.has(row.worker)) workers.set(row.worker, new Map());
      add(workers.get(row.worker)!, row.operationStatus, row);
    }
    return { operations, workers };
  }, [rows, worker]);

  const workerList = byName(workers);
  const visible = showAll ? workerList : workerList.slice(0, WORKER_CARDS);

  return (
    <Stack gap="sm">
      <Group justify="space-between" gap="sm">
        <Title order={4}>{title}</Title>
        {aside}
      </Group>
      {loading ? (
        <Skeleton height={140} radius="lg" />
      ) : operations.size === 0 ? (
        <EmptyState
          icon={
            <IconClock
              size={28}
              stroke={1.4}
              color="var(--mantine-color-dimmed)"
            />
          }
          text="Виконаних операцій немає"
        />
      ) : (
        <>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }}>
            {byName(operations).map(([name, total]) => (
              <Card key={name} withBorder padding="sm">
                <Text size="sm" c="dimmed" lineClamp={1}>
                  {name}
                </Text>
                <Text fz={22} fw={800} c="var(--mantine-primary-color-filled)">
                  {formatNumber(total.quantity, 1)} шт
                </Text>
                <Text size="sm" c="dimmed">
                  {formatDuration(total.seconds)}
                </Text>
              </Card>
            ))}
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
            {visible.map(([name, ops]) => {
              const total = [...ops.values()].reduce(
                (sum, item) => sum + item.seconds,
                0,
              );
              const hours = worked.get(name) ?? 0;
              const percent =
                hours > 0 ? Math.round((total / hours) * 100) : null;
              return (
                <Card key={name} withBorder padding={0}>
                  <Group
                    justify="space-between"
                    wrap="nowrap"
                    px="md"
                    py="xs"
                    bg="var(--mantine-primary-color-light)"
                  >
                    <Anchor
                      component="button"
                      type="button"
                      fw={600}
                      size="sm"
                      lineClamp={1}
                      onClick={() => onWorker(name)}
                      style={{ textAlign: "left" }}
                    >
                      {name}
                    </Anchor>
                    <Group gap={4} wrap="nowrap">
                      {percent !== null && (
                        <Tooltip
                          label={`Відпрацьовано ${formatDuration(hours)}`}
                        >
                          <Badge
                            color={percent >= 100 ? "green" : "orange"}
                            variant="light"
                          >
                            {percent}%
                          </Badge>
                        </Tooltip>
                      )}
                      <Badge leftSection={<IconClock size={12} />} tt="none">
                        {formatDuration(total)}
                      </Badge>
                    </Group>
                  </Group>
                  <Table verticalSpacing={6} horizontalSpacing="md" className="fit-table">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th fw={500} c="dimmed" fz="xs">
                          Операція
                        </Table.Th>
                        <Table.Th fw={500} c="dimmed" fz="xs" ta="right">
                          Кількість
                        </Table.Th>
                        <Table.Th fw={500} c="dimmed" fz="xs" ta="right">
                          Час
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {byName(ops).map(([operation, item]) => (
                        <Table.Tr key={operation}>
                          <Table.Td fz="sm">{operation}</Table.Td>
                          <Table.Td
                            fz="sm"
                            ta="right"
                            fw={700}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {formatNumber(item.quantity, 1)} шт
                          </Table.Td>
                          <Table.Td
                            fz="sm"
                            ta="right"
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {formatDuration(item.seconds)}
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Card>
              );
            })}
          </SimpleGrid>
          {workerList.length > WORKER_CARDS && (
            <Button
              variant="subtle"
              onClick={() => setShowAll(!showAll)}
              style={{ alignSelf: "center" }}
            >
              {showAll
                ? "Згорнути"
                : `Показати всіх працівників (${workerList.length})`}
            </Button>
          )}
        </>
      )}
    </Stack>
  );
}
