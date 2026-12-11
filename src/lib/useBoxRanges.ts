import { useQuery } from '@tanstack/react-query';
import { boardsApi, keys } from '../api/endpoints';
import type { DatePlan } from '../api/types';

/** Production boxes among these tasks (a parcel of rework is not a box of boards). */
export function productionBoxIds(plans: DatePlan[]): number[] {
  return [...new Set(plans.filter((plan) => !plan.rework && plan.boxId != null).map((plan) => plan.boxId!))].sort(
    (a, b) => a - b,
  );
}

/**
 * The serial ranges of production boxes, from the flashers' box reports: box id → "D0000001-D0000050".
 * A box has no range until its boards are flashed and packed.
 */
export function useBoxRanges(boxIds: number[]): Map<number, string> {
  const ranges = useQuery({
    queryKey: keys.boxes('ranges', boxIds),
    queryFn: () => boardsApi.boxRanges(boxIds),
    enabled: boxIds.length > 0,
    staleTime: 60_000,
  });
  return new Map(Object.entries(ranges.data ?? {}).map(([id, text]) => [Number(id), text]));
}
