/**
 * WorkoutGenerationContext helpers (Packet 004 Phase 2). The context is
 * immutable and threaded step-to-step by the DeterministicWorkoutGenerator via
 * copy-on-write; it is frozen so no engine can mutate it. `dropped` is an
 * append-only log; all other fields are write-once (or transformed in sequence).
 */
import type { DroppedSlotRecord, WorkoutGenerationContext } from './types';

type ContextInit = Omit<WorkoutGenerationContext, 'dropped'> & { dropped?: DroppedSlotRecord[] };

/** Build the initial frozen context. */
export function createContext(init: ContextInit): WorkoutGenerationContext {
  return Object.freeze({
    ...init,
    dropped: Object.freeze([...(init.dropped ?? [])]) as DroppedSlotRecord[],
  });
}

/**
 * Return a new frozen context with `patch` applied. If `patch.dropped` is
 * present it is appended to the existing log (never replaced).
 */
export function withContext(
  ctx: WorkoutGenerationContext,
  patch: Partial<WorkoutGenerationContext>,
): WorkoutGenerationContext {
  const { dropped: patchDropped, ...rest } = patch;
  const dropped = patchDropped ? [...ctx.dropped, ...patchDropped] : ctx.dropped;
  return Object.freeze({
    ...ctx,
    ...rest,
    dropped: Object.freeze([...dropped]) as DroppedSlotRecord[],
  });
}
