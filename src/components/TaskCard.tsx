import { useState } from 'react';
import { useLocalStorage } from '@mantine/hooks';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Anchor,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  Progress,
  Select,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconArrowsSplit,
  IconBox,
  IconCheck,
  IconListNumbers,
  IconPlayerPlay,
  IconTruckDelivery,
  IconAlertTriangle,
} from '@tabler/icons-react';
import { keys, plansApi } from '../api/endpoints';
import type { DatePlan } from '../api/types';
import { WorkBadge } from './common';
import { DueBadge, PriorityBadge } from './Deadline';
import { Comment } from './Comment';
import { DefectModal } from './DefectModal';
import { formatDateTime, formatTime } from '../lib/format';
import { useAction } from '../lib/mutations';
import { productionBoxIds, useBoxRanges } from '../lib/useBoxRanges';

const PLAN_KEYS = [['plans'], ['journal'], keys.orders];

/** A production task as a worker sees it: what to do, and the button for the next step. */
export function TaskCard({ plan, mode }: { plan: DatePlan; mode: 'available' | 'active' | 'done' }) {
  const [completing, setCompleting] = useState(false);
  const [splitting, setSplitting] = useState(false);
  const [marking, setMarking] = useState(false);
  // Task by quantity: report what was made and go on (false) or finish (true).
  const [reporting, setReporting] = useState<boolean | null>(null);
  const byQuantity = Boolean(plan.byQuantity);
  const taskTotal = plan.taskQuantity ?? 0;
  const taskDone = plan.taskDoneQuantity ?? 0;
  const boxRanges = useBoxRanges(productionBoxIds([plan]));
  const range = plan.boxId != null ? boxRanges.get(plan.boxId) : undefined;
  // Ticks of the checklist survive a reload until the box is done.
  const [ticked, setTicked] = useLocalStorage<number[]>({ key: `fcat.steps.${plan.id}`, defaultValue: [] });
  const steps = plan.steps ?? [];
  const allTicked = steps.every((step) => ticked.includes(step.id));

  const start = useAction((id: number) => plansApi.start(id), {
    invalidate: PLAN_KEYS,
    success: 'Завдання взято в роботу',
  });

  return (
    <Card withBorder padding="md" radius="lg">
      <Group justify="space-between" align="flex-start" wrap="nowrap" mb="xs">
        <Stack gap={4} style={{ minWidth: 0 }}>
          <Group gap={6}>
            {plan.operationName && !plan.status ? (
              <Badge variant="light" color="slate" tt="none">
                {plan.operationName}
              </Badge>
            ) : (
              <WorkBadge status={plan.status} />
            )}
            {plan.rework && (
              <Badge color="orange" variant="outline" tt="none" leftSection={<IconTruckDelivery size={12} />}>
                №{plan.trackingNumberIn ?? plan.orderRequestId}
              </Badge>
            )}
            {!plan.completed && <PriorityBadge priority={plan.priority} />}
            <DueBadge dueDate={plan.dueDate} done={Boolean(plan.completed)} />
            {byQuantity && (
              <Badge color="gray" variant="outline" tt="none" leftSection={<IconListNumbers size={12} />}>
                на кількість
              </Badge>
            )}
            {plan.boxId && (
              <Badge
                component={Link}
                to={`/box/${plan.boxId}`}
                color="gray"
                variant="outline"
                tt="none"
                leftSection={<IconBox size={12} />}
                style={{ cursor: 'pointer' }}
              >
                коробка {plan.boxId}
              </Badge>
            )}
            {range && (
              <Text size="sm" ff="monospace" c="dimmed" title="Діапазон плат у коробці">
                {range}
              </Text>
            )}
          </Group>
          <Text fw={700} fz="lg" lh={1.25}>
            {plan.productName ?? 'Без продукту'}
          </Text>
        </Stack>
        <Stack gap={0} align="flex-end" style={{ flex: 'none' }}>
          <Text fz={28} fw={800} lh={1}>
            {byQuantity && mode !== 'done'
              ? Math.max(0, taskTotal - taskDone)
              : (plan.actualQuantity ?? plan.quantity ?? 0)}
          </Text>
          <Text size="xs" c="dimmed">
            {byQuantity && mode !== 'done' ? 'шт залишилось' : 'шт'}
          </Text>
        </Stack>
      </Group>

      <Stack gap={2} mb="sm">
        {plan.testType && (
          <Text size="sm" c="dimmed">
            Тип тестування: {plan.testType === 'SPECIAL' ? 'спецтест' : 'звичайний тест'}
          </Text>
        )}
        {plan.status === 'AWAITING_TESTING' && plan.middlePositionTest && (
          <Text size="sm" c="orange">
            Тест середнього положення
          </Text>
        )}
        {plan.caseViewUrl && (
          <Anchor href={plan.caseViewUrl} target="_blank" size="sm">
            Вигляд корпусу
          </Anchor>
        )}
        {byQuantity && mode !== 'done' && (
          <Stack gap={4} my={4}>
            <Text size="sm">
              {plan.operationName ?? 'Операція'}: зроблено {taskDone} з {taskTotal} шт
            </Text>
            <Progress value={taskTotal > 0 ? Math.min(100, (taskDone / taskTotal) * 100) : 0} size="sm" radius="xl" />
          </Stack>
        )}
        {plan.comment && (
          <Comment text={plan.comment} lines={0} />
        )}
        {mode === 'active' && steps.length > 0 && (
          <Stack gap={6} my={6}>
            <Text size="sm" fw={600}>
              Що зробити ({steps.filter((step) => ticked.includes(step.id)).length} з {steps.length})
            </Text>
            {steps.map((step) => (
              <Checkbox
                key={step.id}
                size="md"
                label={step.name}
                checked={ticked.includes(step.id)}
                onChange={(event) => {
                  const on = event.currentTarget.checked;
                  setTicked((list) => (on ? [...list, step.id] : list.filter((id) => id !== step.id)));
                }}
              />
            ))}
          </Stack>
        )}
        {mode === 'active' && plan.startedAt && (
          <Text size="xs" c="dimmed">
            Почато о {formatTime(plan.startedAt)}
          </Text>
        )}
        {mode === 'done' && plan.completedAt && (
          <Text size="xs" c="dimmed">
            Завершено {formatDateTime(plan.completedAt)}
          </Text>
        )}
      </Stack>

      {mode === 'available' && (
        <Button
          fullWidth
          size="md"
          leftSection={<IconPlayerPlay size={18} />}
          loading={start.pending}
          onClick={() => start.run(plan.id).catch(() => undefined)}
        >
          {byQuantity ? 'Розпочати' : 'Взяти в роботу'}
        </Button>
      )}
      {mode === 'active' && byQuantity && (
        <Group grow gap="xs">
          <Button
            size="md"
            variant="default"
            leftSection={<IconListNumbers size={18} />}
            onClick={() => setReporting(false)}
          >
            Вказати зроблене
          </Button>
          <Button size="md" color="teal" leftSection={<IconCheck size={18} />} onClick={() => setReporting(true)}>
            Завершити
          </Button>
        </Group>
      )}
      {mode === 'active' && !byQuantity && (
        <Group grow gap="xs">
          <Button
            size="md"
            variant="default"
            leftSection={<IconArrowsSplit size={18} />}
            onClick={() => setSplitting(true)}
          >
            Поділити
          </Button>
          <Button
            size="md"
            color="teal"
            leftSection={<IconCheck size={18} />}
            disabled={!allTicked}
            title={allTicked ? undefined : 'Спершу відмітьте всі кроки'}
            onClick={() => setCompleting(true)}
          >
            Готово
          </Button>
        </Group>
      )}

      {mode !== 'available' && (
        <Button
          fullWidth
          mt="xs"
          size="xs"
          variant="subtle"
          color="red"
          leftSection={<IconAlertTriangle size={14} />}
          onClick={() => setMarking(true)}
        >
          Позначити брак
        </Button>
      )}
      {marking && <DefectModal plan={plan} onClose={() => setMarking(false)} />}
      {completing && (
        <CompleteModal
          plan={plan}
          doneStepIds={steps.length ? steps.map((step) => step.id) : undefined}
          onClose={() => setCompleting(false)}
        />
      )}
      {splitting && <SplitModal plan={plan} onClose={() => setSplitting(false)} />}
      {reporting !== null && <ReportModal plan={plan} finish={reporting} onClose={() => setReporting(null)} />}
    </Card>
  );
}

/**
 * Task by quantity: the worker says how many they made since they started or last reported.
 * «Вказати зроблене» keeps them on the task; «Завершити» ends their work (0 is allowed then).
 */
function ReportModal({ plan, finish, onClose }: { plan: DatePlan; finish: boolean; onClose: () => void }) {
  const [quantity, setQuantity] = useState<number | ''>('');
  const report = useAction(({ id, qty }: { id: number; qty: number }) => plansApi.report(id, qty, finish), {
    invalidate: [...PLAN_KEYS, ['shifts'], ['production-tasks']],
    success: finish ? 'Роботу над завданням завершено' : 'Зроблене записано',
  });
  const left = Math.max(0, (plan.taskQuantity ?? 0) - (plan.taskDoneQuantity ?? 0));
  const value = quantity === '' ? null : Number(quantity);
  const valid = value !== null && (finish ? value >= 0 : value >= 1);

  return (
    <Modal opened onClose={onClose} title={finish ? 'Завершити роботу' : 'Вказати зроблене'} centered>
      <Stack>
        <Text size="sm">
          {plan.productName}
          {plan.operationName ? ` · ${plan.operationName}` : ''}. Скільки зроблено
          {plan.startedAt ? ` з ${formatTime(plan.startedAt)}` : ''}?
        </Text>
        <NumberInput
          label="Зроблено, шт"
          description={`У завданні залишилось ${left} шт`}
          min={finish ? 0 : 1}
          allowDecimal={false}
          size="md"
          value={quantity}
          onChange={(next) => setQuantity(next === '' ? '' : Number(next))}
          data-autofocus
        />
        {value !== null && value > left && (
          <Text size="xs" c="orange">
            Це більше, ніж залишилось у завданні, на {value - left} шт
          </Text>
        )}
        {!finish && (
          <Text size="xs" c="dimmed">
            Ви й далі працюєте над завданням; наступного разу вкажете, що зробили після цього.
          </Text>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            color="teal"
            disabled={!valid}
            loading={report.pending}
            onClick={() =>
              report
                .run({ id: plan.id, qty: value! })
                .then(onClose)
                .catch(() => undefined)
            }
          >
            {finish ? 'Завершити' : 'Записати'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

function CompleteModal({
  plan,
  doneStepIds,
  onClose,
}: {
  plan: DatePlan;
  doneStepIds?: number[];
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState<number | ''>(plan.quantity ?? 0);
  const complete = useAction(
    ({ id, actual }: { id: number; actual: number | null }) => plansApi.complete(id, actual, doneStepIds),
    { invalidate: [...PLAN_KEYS, ['shifts']], success: 'Завдання виконано' },
  );

  return (
    <Modal opened onClose={onClose} title="Завершити завдання" centered>
      <Stack>
        <Text size="sm">
          {plan.productName}. Скільки фактично зроблено?
        </Text>
        <NumberInput
          label="Фактична кількість"
          min={0}
          max={plan.quantity ?? undefined}
          size="md"
          value={quantity}
          onChange={(value) => setQuantity(value === '' ? '' : Number(value))}
          data-autofocus
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            color="teal"
            loading={complete.pending}
            onClick={async () => {
              try {
                await complete.run({
                  id: plan.id,
                  actual: quantity === '' || quantity === plan.quantity ? null : Number(quantity),
                });
                localStorage.removeItem(`fcat.steps.${plan.id}`);
                onClose();
              } catch {
                /* shown */
              }
            }}
          >
            Завершити
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

function SplitModal({ plan, onClose }: { plan: DatePlan; onClose: () => void }) {
  const assignees = useQuery({ queryKey: keys.plans('assignees'), queryFn: plansApi.assignees });
  const [quantity, setQuantity] = useState<number | ''>(Math.floor((plan.quantity ?? 0) / 2) || '');
  const [target, setTarget] = useState<string | null>(null);
  const split = useAction(
    ({ qty, user }: { qty: number; user: string }) => plansApi.split(plan.id, qty, user),
    { invalidate: PLAN_KEYS, success: 'Частину завдання передано' },
  );

  return (
    <Modal opened onClose={onClose} title="Передати частину завдання" centered>
      <Stack>
        <Text size="sm" c="dimmed">
          Вкажіть, скільки штук і кому передати. У вас залишиться решта.
        </Text>
        <Select
          label="Кому"
          size="md"
          searchable
          data={(assignees.data ?? []).map((user) => ({ value: user.username, label: user.displayName }))}
          value={target}
          onChange={setTarget}
          nothingFoundMessage={assignees.isLoading ? 'Завантаження…' : 'Нікого не знайдено'}
        />
        <NumberInput
          label="Кількість"
          size="md"
          min={1}
          max={(plan.quantity ?? 1) - 1}
          value={quantity}
          onChange={(value) => setQuantity(value === '' ? '' : Number(value))}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            disabled={!target || !quantity}
            loading={split.pending}
            onClick={async () => {
              try {
                await split.run({ qty: Number(quantity), user: target! });
                onClose();
              } catch {
                /* shown */
              }
            }}
          >
            Передати
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
