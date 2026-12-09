import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Group, Skeleton, Stack } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconCalendarOff, IconPlus } from '@tabler/icons-react';
import { boardsApi, keys, plansApi, productionTasksApi } from '../api/endpoints';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { PlanOverview } from '../components/PlanOverview';
import { PlanForm } from '../components/PlanForm';
import { ProductionTaskForm } from '../components/ProductionTaskForm';
import type { DatePlan, ProductionTask } from '../api/types';
import { useDelete } from '../lib/mutations';
import { today } from '../lib/format';

const KINDS = {
  production: {
    title: 'Завдання виробництва',
    description: 'Нові плати: усі незавершені завдання й виконані за обраний день; у кожному завданні коробки та їхні операції',
    empty: 'Немає незавершених завдань виробництва',
  },
  customization: {
    title: 'Завдання переробки',
    description: 'Плати клієнтів: усі незавершені завдання й виконані за обраний день, за посилками',
    empty: 'Немає незавершених завдань переробки',
  },
};

/** The day's tasks of one process: production of new boards, or rework of clients' boards. */
export default function PlansByKindPage({ kind }: { kind: keyof typeof KINDS }) {
  const text = KINDS[kind];
  const [date, setDate] = useState<string | null>(today());
  const day = date ?? today();
  const plans = useQuery({ queryKey: keys.plans('day', day), queryFn: () => plansApi.list({ day }) });
  const rework = kind === 'customization';
  const list = (plans.data ?? []).filter((plan) => Boolean(plan.rework) === rework);
  const planIds = rework ? [] : list.map((plan) => plan.id);
  const boxes = useQuery({
    queryKey: keys.boxes('plans', planIds),
    queryFn: () => boardsApi.boxesOfPlans(planIds),
    enabled: planIds.length > 0,
  });
  const taskIds = [...new Set(list.map((plan) => plan.productionTaskId).filter((id): id is number => id != null))];
  const tasks = useQuery({
    queryKey: ['production-tasks', taskIds],
    queryFn: () => productionTasksApi.list(taskIds),
    enabled: taskIds.length > 0,
  });
  const removeTask = useDelete(productionTasksApi.remove, {
    invalidate: [['plans'], ['production-tasks']],
    what: 'завдання з усіма частинами',
  });
  const [editing, setEditing] = useState<DatePlan | 'new' | null>(null);
  const remove = useDelete(plansApi.remove, { invalidate: [['plans'], keys.orders], what: 'завдання' });
  const removePlan = (plan: DatePlan) =>
    remove(plan.id, rework ? `${plan.productName ?? 'Переробка'} №${plan.trackingNumberIn ?? plan.orderRequestId}` : plan.productName ?? undefined);

  return (
    <Stack gap={0}>
      <PageHeader
        title={text.title}
        description={text.description}
        actions={
          <Group gap="xs">
            <DatePickerInput
              value={date}
              onChange={setDate}
              valueFormat="DD.MM.YYYY"
              leftSection={<IconCalendar size={16} />}
              w={160}
              aria-label="Виконані за день"
            />
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Створити завдання
            </Button>
          </Group>
        }
      />
      {plans.isLoading ? (
        <Skeleton height={240} radius="lg" />
      ) : list.length ? (
        <PlanOverview plans={list} day={day} boxes={boxes.data} tasks={tasks.data} onDeleteTask={(task: ProductionTask) => removeTask(task.id, `Завдання №${task.id} · ${task.productName}`)} onEdit={setEditing} onDelete={removePlan} />
      ) : (
        <EmptyState icon={<IconCalendarOff size={32} stroke={1.5} />} text={text.empty} />
      )}
      {editing === 'new' && !rework && <ProductionTaskForm defaultDate={day} onClose={() => setEditing(null)} />}
      {editing && !(editing === 'new' && !rework) && (
        <PlanForm
          plan={editing === 'new' ? null : editing}
          defaultDate={day}
          kind={kind}
          onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}
