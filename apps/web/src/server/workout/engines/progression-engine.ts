/**
 * ProgressionEngine (Packet 004 §19). Pure. Expands the validated, safety-enforced
 * base week into the mesocycle (PlanWeek[]) using week-based double progression
 * (RIR reduction toward the cap floor; rep-range advancement is user-driven),
 * with the deload week applied. Never exceeds the intensity caps (PD-PR/DL).
 */
import type { PlanDay, PlanWeek, RecommendedIntensity } from '@fitness/types';
import { DELOAD, INTENSITY_CAPS, PROGRESSION_RIR_STEP_PER_WEEK } from '@fitness/config';

export function expandMesocycle(
  baseDays: PlanDay[],
  weeks: number,
  deloadWeekIndex: number | null,
  cap: RecommendedIntensity,
): PlanWeek[] {
  const minRIR = INTENSITY_CAPS[cap].minRIR;
  const result: PlanWeek[] = [];

  for (let week = 0; week < weeks; week += 1) {
    const isDeload = deloadWeekIndex !== null && week === deloadWeekIndex;

    const days: PlanDay[] = baseDays.map((day) => ({
      ...day,
      exercises: day.exercises.map((rx) => {
        if (isDeload) {
          return {
            ...rx,
            sets: Math.max(1, Math.round(rx.sets * DELOAD.volumeMultiplier)),
            targetRIR: rx.targetRIR + DELOAD.extraRIR,
          };
        }
        // Double progression: reduce target RIR by the weekly step, never below
        // the cap floor (caps preserved — WK-PROG-003).
        const progressedRIR = Math.max(minRIR, rx.targetRIR - PROGRESSION_RIR_STEP_PER_WEEK * week);
        return { ...rx, targetRIR: progressedRIR };
      }),
    }));

    result.push({ weekIndex: week, isDeload, days });
  }

  return result;
}
