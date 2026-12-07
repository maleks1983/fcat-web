import dayjs from 'dayjs';
import type { AdminPage } from '../api/types';

/** Enough for months of work; more rows would make the table slow. */
const MAX_ROWS = 20_000;

/**
 * Loads every record of a period although the server returns a limited number at once: a period
 * that comes back cut is split in half until each part fits. Newest days load first. The result
 * is still truncated when one day alone is over the server's limit or MAX_ROWS is reached.
 */
export async function loadFullPeriod<T>(
  load: (from: string, to: string) => Promise<AdminPage<T>>,
  from: string,
  to: string,
  signal?: AbortSignal,
): Promise<AdminPage<T>> {
  const rows: T[] = [];
  let truncated = false;
  const periods: [string, string][] = [[from, to]];
  while (periods.length > 0) {
    if (rows.length >= MAX_ROWS) return { rows, truncated: true };
    signal?.throwIfAborted();
    const [first, last] = periods.pop()!;
    const page = await load(first, last);
    const days = dayjs(last).diff(first, 'day');
    if (page.truncated && days > 0) {
      const middle = dayjs(first).add(Math.floor(days / 2), 'day');
      periods.push(
        [first, middle.format('YYYY-MM-DD')],
        [middle.add(1, 'day').format('YYYY-MM-DD'), last],
      );
      continue;
    }
    for (const row of page.rows) rows.push(row);
    truncated ||= page.truncated;
  }
  return { rows, truncated };
}
