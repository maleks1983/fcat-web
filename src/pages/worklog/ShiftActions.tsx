import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ActionIcon,
  Button,
  Group,
  Modal,
  NumberInput,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import { keys, operationsApi, shiftsApi } from "../../api/endpoints";
import type { WorkShift } from "../../api/types";
import { formatDuration, formatTime, parseDate } from "../../lib/format";
import { useAction } from "../../lib/mutations";

const INVALIDATE = [["shifts"], ["journal"]];

/** Opens a shift for a worker right now (for someone who forgot to press "start"). */
export function StartShiftButton({
  userId,
  name,
}: {
  userId: string;
  name: string;
}) {
  const start = useAction(shiftsApi.start, {
    invalidate: INVALIDATE,
    success: `Зміну відкрито: ${name}`,
  });
  return (
    <Tooltip label="Відкрити зміну зараз">
      <ActionIcon
        variant="light"
        color="teal"
        loading={start.pending}
        onClick={() => void start.run(userId).catch(() => undefined)}
        aria-label="Відкрити зміну зараз"
      >
        <IconPlayerPlay size={16} />
      </ActionIcon>
    </Tooltip>
  );
}

/** Closes a worker's open shift now; the work done in it may be entered on the way. */
export function CloseShiftButton({
  shift,
  name,
}: {
  shift: WorkShift;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip label="Закрити зміну">
        <ActionIcon
          variant="light"
          color="red"
          onClick={() => setOpen(true)}
          aria-label="Закрити зміну"
        >
          <IconPlayerStop size={16} />
        </ActionIcon>
      </Tooltip>
      {open && (
        <CloseShiftModal
          shift={shift}
          name={name}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function CloseShiftModal({
  shift,
  name,
  onClose,
}: {
  shift: WorkShift;
  name: string;
  onClose: () => void;
}) {
  const operations = useQuery({
    queryKey: [...keys.operations, "active"],
    queryFn: () => operationsApi.list(true),
  });
  const [quantities, setQuantities] = useState<Record<number, number>>(() =>
    Object.fromEntries(
      (shift.operations ?? [])
        .filter((op) => op.operationId != null)
        .map((op) => [op.operationId, op.quantity ?? 0]),
    ),
  );
  const complete = useAction(
    () =>
      shiftsApi.complete(
        shift.id,
        Object.entries(quantities)
          .filter(([, quantity]) => quantity > 0)
          .map(([operationId, quantity]) => ({
            operationId: Number(operationId),
            quantity,
          })),
      ),
    { invalidate: INVALIDATE, success: `Зміну закрито: ${name}` },
  );
  // The modal mounts when it is opened, so this is the moment of opening.
  const [openedAt] = useState(() => Date.now());
  const elapsed = shift.startedAt
    ? Math.max(0, (openedAt - (parseDate(shift.startedAt)?.valueOf() ?? openedAt)) / 1000)
    : null;

  return (
    <Modal opened onClose={onClose} title={`Закрити зміну — ${name}`} centered>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Почалась о {formatTime(shift.startedAt)}
          {elapsed != null && ` · триває ${formatDuration(elapsed)}`}. Зміна
          закінчиться зараз.
        </Text>
        <Text size="sm" fw={600}>
          Виконані операції (необов’язково)
        </Text>
        <ScrollArea.Autosize mah={320} type="auto">
          <Stack gap={6}>
            {(operations.data ?? []).map((operation) => (
              <Group
                key={operation.id}
                justify="space-between"
                wrap="nowrap"
                gap="sm"
              >
                <Text size="sm">{operation.name}</Text>
                <NumberInput
                  w={110}
                  min={0}
                  allowDecimal={false}
                  value={quantities[operation.id] ?? ""}
                  placeholder="0"
                  onChange={(value) =>
                    setQuantities((current) => ({
                      ...current,
                      [operation.id]: Number(value) || 0,
                    }))
                  }
                />
              </Group>
            ))}
          </Stack>
        </ScrollArea.Autosize>
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            color="red"
            leftSection={<IconPlayerStop size={16} />}
            loading={complete.pending}
            onClick={async () => {
              try {
                await complete.run(undefined);
                onClose();
              } catch {
                /* shown */
              }
            }}
          >
            Закрити зміну
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
