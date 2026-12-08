import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../../api/endpoints';
import type { Option } from '../../../components/EditableValue';

/** People for a worker cell: those with a flasher number (the stations know workers by it). */
export function useFlasherOptions(): Option[] {
  const people = useQuery({ queryKey: ['admin', 'people'], queryFn: adminApi.people, staleTime: 60_000 });
  return useMemo(
    () =>
      (people.data ?? [])
        .filter((person) => person.flasherId != null)
        .map((person) => ({
          value: String(person.flasherId),
          label: `${person.name} · №${person.flasherId}${person.active ? '' : ' (неактивний)'}`,
        })),
    [people.data],
  );
}
