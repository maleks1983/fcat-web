import { describe, expect, it } from 'vitest';
import type { DatePlan, ProductionTask } from '../api/types';
import { chainProgress } from './chainProgress';

const task = {
  id: 1,
  operations: [
    { id: 10, name: 'Прошивка' },
    { id: 20, name: 'Тест' },
    { id: 30, name: 'Збирання' },
  ],
} as ProductionTask;

let nextId = 1;
function box(boxId: number, operationId: number, quantity: number, done = false, actual?: number): DatePlan {
  return {
    id: nextId++, boxId, operationId, quantity, actualQuantity: actual ?? null,
    completed: done, rework: false, productionTaskId: 1,
  } as DatePlan;
}

describe('chainProgress', () => {
  it('counts each box by its latest step along the task operations', () => {
    // 100 at flashing (not done), 100 tested and waiting for assembly.
    const plans = [box(1, 10, 100), box(2, 10, 100, true), box(2, 20, 100, true), box(2, 30, 100)];
    const { percent, steps } = chainProgress(plans, task, 200);
    expect(steps.map((step) => step.percent)).toEqual([50, 50, 0]);
    expect(percent).toBe(33);
  });

  it('counts the quantity not seen any more as finished', () => {
    // 300 ordered, only one box of 100 is still listed (the rest finished on earlier days).
    const { percent, steps } = chainProgress([box(1, 20, 100)], task, 300);
    expect(steps.map((step) => step.percent)).toEqual([100, 67, 67]);
    expect(percent).toBe(78);
  });

  it('follows the rework stages for a parcel without a task', () => {
    const rework = { id: nextId++, boxId: 5, rework: true, status: 'AWAITING_TESTING', quantity: 10, completed: false } as DatePlan;
    const { steps, percent } = chainProgress([rework], null, 10);
    expect(steps).toHaveLength(4);
    expect(steps.map((step) => step.percent)).toEqual([100, 100, 0, 0]);
    expect(percent).toBe(50);
  });

  it('is zero without a quantity', () => {
    expect(chainProgress([], task, 0).percent).toBe(0);
  });
});
