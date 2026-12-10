import type { Operation } from '../api/types';

/** A chain operation: the reference fields the chain editor needs. */
export type ChainOperation = Pick<Operation, 'id' | 'name'> & { workerRole?: string | null };

/** Ids of the steps chosen under the chain's groups. */
export function chosenStepIds(chosen: ChainOperation[], allOperations: Operation[], skippedSteps: number[]) {
  return chosen.flatMap((op) =>
    allOperations.filter((step) => step.parentId === op.id && !skippedSteps.includes(step.id)).map((step) => step.id),
  );
}
