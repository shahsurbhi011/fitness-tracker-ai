/**
 * RecoveryEngine (Packet 004 §20, §21). Pure. Lays out the training week by
 * count (PD-SCH-01 — the user assigns calendar days), guarantees a rest day at
 * high frequency, validates ≥48h/muscle spacing feasibility, and marks the
 * deload week for the mesocycle.
 */
import type { WorkoutTemplate } from '@fitness/types';
import { DELOAD, MAX_TRAINING_DAYS, MESOCYCLE_WEEKS } from '@fitness/config';
import type { RecoveryLayout } from '../types';

/**
 * Full-body templates train the whole body each session, so ≥48h/muscle spacing
 * requires rest days interleaved — feasible while training days ≤ 4 over a
 * 7-day week. Split templates (upper/lower, PPL) alternate muscle groups, so
 * spacing holds by construction. Scheduling is by count; the user places days.
 */
function spacingFeasible(splitType: WorkoutTemplate['splitType'], effectiveDays: number): boolean {
  if (splitType !== 'full_body') return true;
  return effectiveDays <= 4;
}

export function planRecovery(
  template: WorkoutTemplate,
  effectiveDays: number,
  weeks: number,
): RecoveryLayout {
  const trainingDayIndices = template.days.slice(0, effectiveDays).map((day) => day.dayIndex);
  const restDayCount = Math.max(0, 7 - effectiveDays);
  const deloadWeekIndex = weeks >= MESOCYCLE_WEEKS ? DELOAD.weekIndex : null;
  const spacingOk =
    effectiveDays <= MAX_TRAINING_DAYS && spacingFeasible(template.splitType, effectiveDays);

  return { trainingDayIndices, restDayCount, deloadWeekIndex, spacingOk };
}
