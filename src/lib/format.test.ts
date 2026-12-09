import { describe, expect, it } from 'vitest';
import { formatDuration, formatTimer, isoDate, matchesSearch, splitSeconds, toIsoDateTime } from './format';
import { countGroups, groupKey } from './planGroups';
import type { DatePlan } from '../api/types';

describe('dates from the backend', () => {
  it('reads every format the DTOs send', () => {
    expect(isoDate('2026-12-08')).toBe('2026-12-08');
    expect(isoDate('2026-12-08T10:15:30.123456')).toBe('2026-12-08');
    expect(isoDate('08.12.2026')).toBe('2026-12-08');
    expect(isoDate([2026, 12, 8, 10, 15])).toBe('2026-12-08');
    expect(isoDate('31.02.2026')).toBeNull();
    expect(isoDate('')).toBeNull();
    expect(toIsoDateTime('08.12.2026 10:15')).toBe('2026-12-08T10:15:00');
  });
});

describe('durations', () => {
  it('formats and splits seconds', () => {
    expect(formatDuration(3725)).toBe('1 год 2 хв');
    expect(formatDuration(59)).toBe('59 сек');
    expect(splitSeconds(7200)).toEqual({ amount: 2, unit: 3600 });
    expect(splitSeconds(90)).toEqual({ amount: 90, unit: 1 });
    expect(formatTimer(120)).toBe('2 хв');
    expect(formatTimer(null)).toBe('—');
  });
});

describe('search and groups', () => {
  it('searches case-insensitively in Ukrainian', () => {
    expect(matchesSearch('прош', 'Прошивка')).toBe(true);
    expect(matchesSearch('', null)).toBe(true);
    expect(matchesSearch('x', null, 'abc')).toBe(false);
  });

  it('groups rework by parcel and production by task', () => {
    const plans = [
      { id: 1, rework: true, orderRequestId: 7, productionTaskId: 3 },
      { id: 2, rework: true, orderRequestId: 7, productionTaskId: 4 },
      { id: 3, rework: false, orderRequestId: null, productionTaskId: 9 },
      { id: 4, rework: false, orderRequestId: null, productionTaskId: null },
    ] as DatePlan[];
    expect(plans.map(groupKey)).toEqual(['parcel:7', 'parcel:7', 'task:9', 'plan:4']);
    expect(countGroups(plans)).toBe(3);
  });
});
