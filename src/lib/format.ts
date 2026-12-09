import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import 'dayjs/locale/uk';

dayjs.locale('uk');

export const today = () => dayjs().format('YYYY-MM-DD');

const DMY = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const TIME = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/**
 * Any date the backend sends, as dayjs, or null when there is none or it cannot be read.
 * Most fields are ISO strings ("2026-12-08", "2026-12-08T10:15:30.123456"), but some DTOs
 * send "08.12.2026" (the browser reads that as 12 August, or not at all), a LocalTime
 * ("10:15:00"), a Jackson array ([2026, 12, 8, 10, 15]) or epoch milliseconds.
 */
export function parseDate(value: unknown): Dayjs | null {
  if (value === null || value === undefined || value === '') return null;
  let date: Dayjs;
  if (dayjs.isDayjs(value)) date = value;
  else if (value instanceof Date || typeof value === 'number') date = dayjs(value);
  else if (Array.isArray(value)) {
    if (value.length < 3 || value.some((part) => typeof part !== 'number')) return null;
    const [year, month, day, hour = 0, minute = 0, second = 0, nano = 0] = value as number[];
    date = dayjs(new Date(year, month - 1, day, hour, minute, second, Math.floor(nano / 1e6)));
  } else if (typeof value === 'string') {
    const text = value.trim();
    const dmy = DMY.exec(text);
    const time = TIME.exec(text);
    if (dmy) {
      const [, day, month, year, hour = '0', minute = '0', second = '0'] = dmy;
      date = dayjs(new Date(+year, +month - 1, +day, +hour, +minute, +second));
      if (date.date() !== +day) return null; // 31.02 and the like
    } else if (time) {
      const [, hour, minute, second = '0'] = time;
      date = dayjs().startOf('day').hour(+hour).minute(+minute).second(+second);
    } else date = dayjs(text);
  } else return null;
  return date.isValid() ? date : null;
}

/** A backend date as "YYYY-MM-DD" (for comparing, sorting and date pickers), or null. */
export function isoDate(value: unknown): string | null {
  return parseDate(value)?.format('YYYY-MM-DD') ?? null;
}

/** A backend date as a Date for a date picker, or null (never an invalid Date). */
export function toDateValue(value: unknown): Date | null {
  return parseDate(value)?.toDate() ?? null;
}

/** A backend date in any format, in the given dayjs pattern; '—' when there is none. */
export function formatAs(value: unknown, pattern: string, empty = '—'): string {
  if (value === null || value === undefined || value === '') return empty;
  const date = parseDate(value);
  return date ? date.format(pattern) : String(value);
}

export function formatDate(value: unknown): string {
  return formatAs(value, 'DD.MM.YYYY');
}

export function formatDateTime(value: unknown): string {
  return formatAs(value, 'DD.MM.YYYY HH:mm');
}

export function formatTime(value: unknown): string {
  return formatAs(value, 'HH:mm');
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

/** The largest unit (in seconds) that keeps the number whole: 7200 → 2 × 3600, 90 → 90 × 1. */
export function splitSeconds(seconds: number): { amount: number; unit: number } {
  const unit = [3600, 60].find((size) => seconds > 0 && seconds % size === 0) ?? 1;
  return { amount: seconds / unit, unit };
}

/** A timer setting, exact and in one unit: 7200 → "2 год", 120 → "2 хв", 90 → "90 сек". */
export function formatTimer(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—';
  const { amount, unit } = splitSeconds(seconds);
  return `${amount} ${unit === 3600 ? 'год' : unit === 60 ? 'хв' : 'сек'}`;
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
  return isoDate(value);
}

/** Value for a backend LocalDateTime field. */
export function toIsoDateTime(value: Date | string | null | undefined): string | null {
  return parseDate(value)?.format('YYYY-MM-DDTHH:mm:ss') ?? null;
}

/** Case-insensitive "contains" over any values, for table search. */
export function matchesSearch(search: string, ...values: unknown[]): boolean {
  const needle = search.trim().toLocaleLowerCase('uk-UA');
  if (!needle) return true;
  return values.some((value) =>
    String(value ?? '').toLocaleLowerCase('uk-UA').includes(needle),
  );
}
