import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Select,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { DateInput, MonthPickerInput } from "@mantine/dates";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconLock,
  IconRefresh,
  IconPlus,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { journalApi, keys, shiftsApi, usersApi } from "../api/endpoints";
import type { User, WorkShift, WorkerCompletion } from "../api/types";
import { WORKER_ROLES } from "../auth/AuthContext";
import { DataTable } from "../components/DataTable";
import type { Column } from "../components/DataTable";
import { PageHeader, RowActions } from "../components/common";
import { EmptyState } from "../components/Section";
import {
  formatDuration,
  formatNumber,
  formatTime,
  personName,
  today,
} from "../lib/format";
import { useAction, useDelete } from "../lib/mutations";
import { ShiftForm } from "./admin/ShiftsSection";
import { CloseShiftButton, StartShiftButton } from "./worklog/ShiftActions";

type Tab = "actual" | "normative";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Work log: the hours actually worked (shifts) and the work done measured by the norms. */
export default function WorkLogPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "normative" ? "normative" : "actual";
  const worker = params.get("worker");

  const show = (next: Tab, nextWorker: string | null = worker) => {
    const search = new URLSearchParams();
    if (next === "normative") search.set("tab", next);
    if (nextWorker) search.set("worker", nextWorker);
    setParams(search, { replace: true });
  };

  return (
    <Stack gap="lg">
      <PageHeader
        title="Журнал роботи"
        description="Відпрацьований час і виконана робота за нормативом"
      />
      <SegmentedControl
        value={tab}
        onChange={(value) => show(value as Tab)}
        data={[
          { value: "actual", label: "Фактично" },
          { value: "normative", label: "Норматив" },
        ]}
        style={{ alignSelf: "flex-start" }}
      />
      {tab === "actual" ? (
        <ActualTab onWorker={(name) => show("normative", name)} />
      ) : (
        <NormativeTab
          worker={worker}
          onWorker={(name) => show("normative", name)}
        />
      )}
    </Stack>
  );
}

/* ─────────────────────────── Фактично ─────────────────────────── */

type ShiftRow = { user: User; name: string; shift: WorkShift | null };

function shiftState(shift: WorkShift | null) {
  if (!shift)
    return (
      <Text c="dimmed" size="sm">
        Не розпочато
      </Text>
    );
  return shift.status === "IN_PROGRESS" ? (
    <Badge color="blue" tt="none">
      Зміна відкрита
    </Badge>
  ) : (
    <Badge color="green" variant="light" tt="none">
      Завершена
    </Badge>
  );
}

function DayPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  return (
    <Group gap={4} wrap="nowrap">
      <ActionIcon
        variant="default"
        size="lg"
        onClick={() =>
          onChange(dayjs(value).subtract(1, "day").format("YYYY-MM-DD"))
        }
        aria-label="Попередній день"
      >
        <IconChevronLeft size={16} />
      </ActionIcon>
      <DateInput
        value={dayjs(value).toDate()}
        onChange={(date) => date && onChange(dayjs(date).format("YYYY-MM-DD"))}
        valueFormat="DD.MM.YYYY"
        w={130}
      />
      <ActionIcon
        variant="default"
        size="lg"
        onClick={() =>
          onChange(dayjs(value).add(1, "day").format("YYYY-MM-DD"))
        }
        aria-label="Наступний день"
      >
        <IconChevronRight size={16} />
      </ActionIcon>
    </Group>
  );
}

function ActualTab({ onWorker }: { onWorker: (name: string) => void }) {
  const [day, setDay] = useState(today());
  const [filter, setFilter] = useState<"all" | "with" | "without">("all");
  const [editing, setEditing] = useState<{
    shift: WorkShift | null;
    preset?: { userId: string; workDate: string };
  } | null>(null);

  const users = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
  const shifts = useQuery({
    queryKey: keys.shifts("all"),
    queryFn: shiftsApi.list,
  });
  const remove = useDelete(shiftsApi.remove, {
    invalidate: [["shifts"], ["journal"]],
    what: "запис журналу",
  });

  const rows = useMemo<ShiftRow[]>(() => {
    const byUser = new Map<string, WorkShift>();
    for (const shift of shifts.data ?? []) {
      if (shift.workDate === day && !byUser.has(shift.userId))
        byUser.set(shift.userId, shift);
    }
    return (
      (users.data ?? [])
        // Active workers, and anyone who has a shift that day (also someone deactivated since).
        .filter(
          (user) =>
            byUser.has(user.id) ||
            (user.active !== false &&
              user.roles.some((role) => WORKER_ROLES.includes(role))),
        )
        .map((user) => ({
          user,
          name:
            personName(user.lastName, user.firstName, user.secondName) ||
            user.phone,
          shift: byUser.get(user.id) ?? null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "uk"))
    );
  }, [users.data, shifts.data, day]);

  const workerLink = (row: ShiftRow) => (
    <Anchor
      component="button"
      type="button"
      fw={600}
      size="sm"
      onClick={() => onWorker(row.name)}
    >
      {row.name}
    </Anchor>
  );

  const withShift = rows.filter((row) => row.shift).length;
  const shown = rows.filter(
    (row) => filter === "all" || (filter === "with") === Boolean(row.shift),
  );

  const columns: Column<ShiftRow>[] = [
    {
      key: "name",
      label: "Працівник",
      render: (row) => workerLink(row),
      hideOnMobile: true,
    },
    {
      key: "start",
      label: "Початок",
      value: (row) => row.shift?.startedAt ?? "",
      render: (row) => formatTime(row.shift?.startedAt),
      searchable: false,
    },
    {
      key: "finish",
      label: "Кінець",
      value: (row) => row.shift?.finishedAt ?? "",
      render: (row) => formatTime(row.shift?.finishedAt),
      searchable: false,
    },
    {
      key: "duration",
      label: "Тривалість",
      value: (row) => row.shift?.actualSeconds ?? -1,
      render: (row) =>
        row.shift?.actualSeconds != null
          ? formatDuration(row.shift.actualSeconds)
          : "—",
      align: "right",
      searchable: false,
    },
    {
      key: "status",
      label: "Статус",
      value: (row) => (row.shift ? row.shift.status : ""),
      render: (row) => shiftState(row.shift),
      searchable: false,
    },
  ];

  return (
    <Stack gap="sm">
      <Group justify="space-between" wrap="wrap" gap="sm">
        <DayPicker value={day} onChange={setDay} />
        <SegmentedControl
          value={filter}
          onChange={(value) => setFilter(value as typeof filter)}
          data={[
            { value: "all", label: `Усі ${rows.length}` },
            { value: "with", label: `Працювали ${withShift}` },
            { value: "without", label: `Без зміни ${rows.length - withShift}` },
          ]}
        />
      </Group>
      <DataTable
        rows={users.data && shifts.data ? shown : undefined}
        loading={users.isLoading || shifts.isLoading}
        error={users.error ?? shifts.error}
        columns={columns}
        rowKey={(row) => row.user.id}
        cardTitle={workerLink}
        searchPlaceholder="Пошук за прізвищем"
        emptyText="Нікого не знайдено"
        pageSize={50}
        rowActions={(row) =>
          row.shift ? (
            <Group gap={4} wrap="nowrap">
              {row.shift.status === "IN_PROGRESS" && (
                <CloseShiftButton shift={row.shift} name={row.name} />
              )}
              <RowActions
                onEdit={() => setEditing({ shift: row.shift })}
                onDelete={() => remove(row.shift!.id, row.name)}
              />
            </Group>
          ) : (
            <Group gap={4} wrap="nowrap">
              {day === today() && (
                <StartShiftButton userId={row.user.id} name={row.name} />
              )}
              <Tooltip label="Додати час роботи">
                <ActionIcon
                  variant="light"
                  onClick={() =>
                    setEditing({
                      shift: null,
                      preset: { userId: row.user.id, workDate: day },
                    })
                  }
                  aria-label="Додати час роботи"
                >
                  <IconPlus size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          )
        }
      />
      {editing && (
        <ShiftForm
          shift={editing.shift}
          preset={editing.preset}
          onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}

/* ─────────────────────────── Норматив ─────────────────────────── */

function NormativeTab({
  worker,
  onWorker,
}: {
  worker: string | null;
  onWorker: (name: string | null) => void;
}) {
  const [day, setDay] = useState(today());
  const [month, setMonth] = useState(dayjs().format("YYYY-MM"));
  const monthStart = dayjs(`${month}-01`);
  const monthFrom = monthStart.format("YYYY-MM-DD");
  const monthTo = monthStart.endOf("month").format("YYYY-MM-DD");

  const daily = useQuery({
    queryKey: keys.journal("all", day, day),
    queryFn: () => journalApi.completion(day, day),
  });
  const monthly = useQuery({
    queryKey: keys.journal("all", monthFrom, monthTo),
    queryFn: () => journalApi.completion(monthFrom, monthTo),
  });
  const shifts = useQuery({
    queryKey: keys.shifts("all"),
    queryFn: shiftsApi.list,
  });
  const monthInfo = useQuery({
    queryKey: keys.journal("month", month),
    queryFn: () => journalApi.month(month),
  });
  const closeMonth = useAction(() => journalApi.closeMonth(month), {
    invalidate: [["journal"]],
    success: "Місяць перераховано",
  });
  const closedAt = monthInfo.data?.closedAt ?? null;
  const isPast = month < dayjs().format("YYYY-MM");

  // Hours worked per person, for the "норма" percentage.
  const worked = (from: string, to: string) => {
    const map = new Map<string, number>();
    for (const shift of shifts.data ?? []) {
      if (shift.workDate < from || shift.workDate > to || !shift.userName)
        continue;
      map.set(
        shift.userName,
        (map.get(shift.userName) ?? 0) + (shift.actualSeconds ?? 0),
      );
    }
    return map;
  };

  const workerNames = useMemo(
    () =>
      [
        ...new Set(
          (monthly.data ?? [])
            .concat(daily.data ?? [])
            .map((row) => row.worker),
        ),
      ].sort((a, b) => a.localeCompare(b, "uk")),
    [daily.data, monthly.data],
  );

  return (
    <Stack gap="lg">
      <Group gap="md" align="flex-end" wrap="wrap">
        <Stack gap={4}>
          <Text size="sm" fw={500}>
            День
          </Text>
          <DayPicker value={day} onChange={setDay} />
        </Stack>
        <MonthPickerInput
          label="Місяць"
          value={monthStart.toDate()}
          onChange={(value) =>
            value && setMonth(dayjs(value).format("YYYY-MM"))
          }
          valueFormat="MMMM YYYY"
          w={170}
          styles={{ input: { textTransform: "capitalize" } }}
        />
        <Select
          label="Працівник"
          placeholder="Усі працівники"
          searchable
          clearable
          data={
            worker && !workerNames.includes(worker)
              ? [worker, ...workerNames]
              : workerNames
          }
          value={worker}
          onChange={onWorker}
          w={260}
          leftSection={<IconUsers size={16} />}
        />
      </Group>

      {worker && (
        <Card withBorder padding="md" bg="var(--mantine-primary-color-light)">
          <Group justify="space-between" wrap="wrap">
            <Group gap="sm" wrap="nowrap">
              <IconUserCircle
                size={32}
                stroke={1.4}
                color="var(--mantine-primary-color-filled)"
              />
              <Stack gap={0}>
                <Text size="xs" c="dimmed">
                  Виконана робота працівника
                </Text>
                <Text fw={700} fz="lg">
                  {worker}
                </Text>
              </Stack>
            </Group>
            <Button
              variant="default"
              size="xs"
              leftSection={<IconUsers size={14} />}
              onClick={() => onWorker(null)}
            >
              Усі працівники
            </Button>
          </Group>
        </Card>
      )}

      <Report
        title={`За день: ${dayjs(day).format("DD.MM.YYYY")}`}
        rows={daily.data}
        loading={daily.isLoading}
        worker={worker}
        worked={worked(day, day)}
        onWorker={onWorker}
      />
      <Report
        title={`За місяць: ${capitalize(monthStart.format("MMMM YYYY"))}`}
        rows={monthly.data}
        loading={monthly.isLoading}
        worker={worker}
        worked={
          closedAt
            ? new Map(
                (monthInfo.data?.hours ?? []).map((row) => [
                  row.worker,
                  row.workedSeconds,
                ]),
              )
            : worked(monthFrom, monthTo)
        }
        onWorker={onWorker}
        aside={
          isPast && monthInfo.data ? (
            <Group gap="xs">
              {closedAt ? (
                <Tooltip label="Підсумки записано й більше не перераховуються щоразу. Після виправлень заднім числом натисніть «Перерахувати».">
                  <Badge
                    variant="light"
                    color="teal"
                    tt="none"
                    leftSection={<IconLock size={12} />}
                  >
                    Закрито {dayjs(closedAt).format("DD.MM.YYYY HH:mm")}
                  </Badge>
                </Tooltip>
              ) : (
                <Badge variant="light" color="yellow" tt="none">
                  Не закрито
                </Badge>
              )}
              <Button
                size="xs"
                variant="default"
                leftSection={<IconRefresh size={14} />}
                loading={closeMonth.pending}
                onClick={() => closeMonth.run(undefined)}
              >
                {closedAt ? "Перерахувати" : "Закрити місяць"}
              </Button>
            </Group>
          ) : null
        }
      />
    </Stack>
  );
}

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
function Report({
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
  aside?: React.ReactNode;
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
