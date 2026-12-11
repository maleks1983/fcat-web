import { useMemo } from 'react';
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
export function useBoxRanges(plans: DatePlan[]): Map<number, string> {
  const boxIds = useMemo(() => productionBoxIds(plans), [plans]);
  const datePlanIds = useMemo(
    () => [...new Set(plans.filter((plan) => !plan.rework && plan.boxId != null).map((plan) => plan.id))].sort((a, b) => a - b),
    [plans],
  );
  const ranges = useQuery({
    queryKey: keys.boxes('ranges', boxIds, datePlanIds),
    queryFn: async () => {
      // Older backends do not have /box-reports/ranges yet. A missing optional
      // endpoint must not discard the reports lookup, which can still map a
      // completed flashing plan to the current operation through its box id.
      const [byBox, reports] = await Promise.all([
        boxIds.length
          ? boardsApi.boxRanges(boxIds).catch(() => ({} as Record<string, string>))
          : Promise.resolve({} as Record<string, string>),
        datePlanIds.length ? boardsApi.boxesOfPlans(datePlanIds) : Promise.resolve([]),
      ]);
      const result = new Map<number, string>(Object.entries(byBox).map(([id, text]) => [Number(id), text]));
      for (const report of reports) {
        if (!report.serialNumbersText) continue;
        const plan = plans.find((item) => item.id === report.datePlanId && item.boxId != null);
        if (plan) result.set(plan.boxId!, report.serialNumbersText);
        // Some backend versions return the production box number instead of
        // datePlanId for a report. Keep the direct box mapping as a fallback.
        if (report.boxNumber != null && !result.has(report.boxNumber)) {
          result.set(report.boxNumber, report.serialNumbersText);
        }
      }
      return result;
    },
    enabled: boxIds.length > 0 || datePlanIds.length > 0,
    staleTime: 60_000,
  });
  return useMemo(() => ranges.data ?? new Map<number, string>(), [ranges.data]);
}

const SERIAL = /^([a-zа-яіїєґ]*)(\d+)$/i;

/**
 * Whether a box range matches the search: as text ("D00000" finds "D0000001-D0000050"),
 * or as a serial number inside it ("D0000025" finds "D0000001-D0000050").
 */
export function rangeMatches(range: string | undefined, search: string): boolean {
  const needle = search.trim().toLocaleLowerCase('uk-UA');
  if (!range || !needle) return false;
  const text = range.toLocaleLowerCase('uk-UA');
  if (text.includes(needle)) return true;
  const serial = SERIAL.exec(needle);
  if (!serial) return false;
  const number = Number(serial[2]);
  // A report may hold several pieces: "D0000001-D0000050, D0000060-D0000070".
  return text.split(/[,;\s]+/).some((piece) => {
    const [from, to = from] = piece.split('-');
    const low = SERIAL.exec(from ?? '');
    const high = SERIAL.exec(to);
    if (!low || !high || low[1] !== serial[1] || high[1] !== serial[1]) return false;
    return number >= Number(low[2]) && number <= Number(high[2]);
  });
}
