import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Group, Skeleton, Stack } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconCalendarOff } from '@tabler/icons-react';
import { keys, plansApi } from '../api/endpoints';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { PlanOverview } from '../components/PlanOverview';
import { today } from '../lib/format';

const KINDS = {
  production: {
    title: 'Завдання виробництва',
    description: 'Нові плати: що на день заплановано виготовити й прошити',
    empty: 'На цей день немає завдань виробництва',
  },
  customization: {
    title: 'Завдання переробки',
    description: 'Плати клієнтів: переробка й перепрошивка за замовленнями',
    empty: 'На цей день немає завдань переробки',
  },
};

/** The day's tasks of one process: production of new boards, or rework of clients' boards. */
export default function PlansByKindPage({ kind }: { kind: keyof typeof KINDS }) {
  const text = KINDS[kind];
  const [date, setDate] = useState<string | null>(today());
  const day = date ?? today();
  const plans = useQuery({ queryKey: keys.plans('date', day), queryFn: () => plansApi.list({ date: day }) });
  const rework = kind === 'customization';
  const list = (plans.data ?? []).filter((plan) => Boolean(plan.rework) === rework);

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
              aria-label="День"
            />
          </Group>
        }
      />
      {plans.isLoading ? (
        <Skeleton height={240} radius="lg" />
      ) : list.length ? (
        <PlanOverview plans={list} />
      ) : (
        <EmptyState icon={<IconCalendarOff size={32} stroke={1.5} />} text={text.empty} />
      )}
    </Stack>
  );
}
