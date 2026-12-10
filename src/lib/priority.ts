import dayjs from 'dayjs';
import type { Priority } from '../api/types';
import { isoDate, parseDate } from './format';

export const PRIORITIES: { value: Priority; label: string; color: string }[] = [
  { value: 'NORMAL', label: 'Звичайний', color: 'gray' },
  { value: 'HIGH', label: 'Високий', color: 'orange' },
  { value: 'URGENT', label: 'Терміново', color: 'red' },
];

const RANK: Record<Priority, number> = { URGENT: 0, HIGH: 1, NORMAL: 2 };

export const priorityRank = (priority: Priority | null | undefined) => RANK[priority ?? 'NORMAL'] ?? 2;

/**
 * Urgent work first, then the nearest deadline (no deadline last). Use it to order tasks,
 * parcels and queue groups, so what burns is always on top.
 */
export function byUrgency(
  a: { priority?: Priority | null; dueDate?: string | null },
  b: { priority?: Priority | null; dueDate?: string | null },
): number {
  const rank = priorityRank(a.priority) - priorityRank(b.priority);
  if (rank !== 0) return rank;
  const left = isoDate(a.dueDate);
  const right = isoDate(b.dueDate);
  if (left === right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  return left < right ? -1 : 1;
}

/** Days until the deadline: negative when overdue, null without one. */
export function daysLeft(dueDate: string | null | undefined): number | null {
  const due = parseDate(dueDate);
  return due ? due.startOf('day').diff(dayjs().startOf('day'), 'day') : null;
}

/** The deadline has passed and the work is not done. */
export const isOverdue = (dueDate: string | null | undefined, done = false) => !done && (daysLeft(dueDate) ?? 0) < 0;

