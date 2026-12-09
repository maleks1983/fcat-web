import type { DatePlan, ProductionTask } from '../api/types';
import { WORK_LABELS } from './labels';

/** The rework stages a parcel without a task goes through, in order. */
const REWORK_STEPS = ['AWAITING_DISASSEMBLY', 'AWAITING_FLASH', 'AWAITING_TESTING', 'AWAITING_ASSEMBLY'];

/**
 * How far the boards got along the chain: for each operation the share of the quantity that
 * passed it, and the whole chain's share. Every box counts by its latest step (that step too when
 * it is finished). Boxes finished on earlier days are no longer listed, so the quantity not seen
 * at all counts as having passed every operation.
 */
export function chainProgress(
  plans: DatePlan[],
  task: ProductionTask | null,
  total: number,
): { percent: number; steps: { name: string; percent: number }[] } {
  const names = task?.operations.length
    ? task.operations.map((op) => op.name)
    : plans[0]?.rework
      ? REWORK_STEPS.map((step) => WORK_LABELS[step] ?? step)
      : [plans[0]?.operationName ?? 'Виконано'];
  const stepOf = (plan: DatePlan) => {
    if (task?.operations.length) return Math.max(0, task.operations.findIndex((op) => op.id === plan.operationId));
    if (plan.rework) return Math.max(0, REWORK_STEPS.indexOf(plan.status ?? ''));
    return 0;
  };
  const latest = new Map<number, DatePlan>();
  for (const plan of plans) {
    const box = plan.boxId ?? plan.id;
    const seen = latest.get(box);
    if (!seen || stepOf(plan) > stepOf(seen) || (stepOf(plan) === stepOf(seen) && plan.id > seen.id)) latest.set(box, plan);
  }
  const passed = names.map(() => 0);
  let seenQty = 0;
  for (const plan of latest.values()) {
    const qty = plan.completed ? (plan.actualQuantity ?? plan.quantity ?? 0) : (plan.quantity ?? 0);
    seenQty += qty;
    const behind = stepOf(plan) + (plan.completed ? 1 : 0);
    for (let i = 0; i < behind && i < passed.length; i++) passed[i] += qty;
  }
  const hidden = Math.max(0, total - seenQty);
  const share = (qty: number) => (total > 0 ? Math.min(100, Math.round((qty / total) * 100)) : 0);
  const steps = names.map((name, i) => ({ name, percent: share(passed[i] + hidden) }));
  const percent = steps.length ? Math.round(steps.reduce((sum, step) => sum + step.percent, 0) / steps.length) : 0;
  return { percent, steps };
}
