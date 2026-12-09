import type { DatePlan } from '../api/types';

/** Rework is grouped by the client's parcel (order), production by the production task. */
export const groupKey = (plan: DatePlan) =>
  plan.rework
    ? `parcel:${plan.orderRequestId}`
    : plan.productionTaskId
      ? `task:${plan.productionTaskId}`
      : `plan:${plan.id}`;

/** How many parcels or production tasks the plans make up. */
export const countGroups = (plans: DatePlan[]) => new Set(plans.map(groupKey)).size;
