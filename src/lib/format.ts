import dayjs from 'dayjs';
import 'dayjs/locale/uk';

dayjs.locale('uk');

export const today = () => dayjs().format('YYYY-MM-DD');

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = dayjs(value);
  return date.isValid() ? date.format('DD.MM.YYYY') : value;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = dayjs(value);
  return date.isValid() ? date.format('DD.MM.YYYY HH:mm') : value;
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = dayjs(value);
  return date.isValid() ? date.format('HH:mm') : value;
}

/** 3725 → "1 год 2 хв". */
export function formatDuration(totalSeconds: number | null | undefined): string {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours) return `${hours} год ${minutes} хв`;
  if (minutes) return `${minutes} хв`;
  return `${seconds % 60} сек`;
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('uk-UA', { maximumFractionDigits: digits });
}

export function personName(...parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ').trim();
}

/** Value for a backend LocalDate field, from a date picker value. */
export function toIsoDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : null;
}

/** Value for a backend LocalDateTime field. */
export function toIsoDateTime(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DDTHH:mm:ss') : null;
}

/** Case-insensitive "contains" over any values, for table search. */
export function matchesSearch(search: string, ...values: unknown[]): boolean {
  const needle = search.trim().toLocaleLowerCase('uk-UA');
  if (!needle) return true;
  return values.some((value) =>
    String(value ?? '').toLocaleLowerCase('uk-UA').includes(needle),
  );
}
