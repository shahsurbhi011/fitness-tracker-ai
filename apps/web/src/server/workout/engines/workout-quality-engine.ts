/**
 * WorkoutQualityEngine (Packet 004 §16.7). Pure. Validates the assembled plan
 * against the quality invariants before persistence (single bounded pass — no
 * destructive repair needed given upstream correctness; issues are recorded and
 * the plan is returned flagged if any hard invariant fails). Defense-in-depth
 * re-check of the safety exclusions.
 */
import type { Exercise, FitnessProfile, PlanWeek, SafetyContext } from '@fitness/types';
import { VOLUME_BY_EXPERIENCE } from '@fitness/config';
import type { QualityIssue, QualityReport } from '../types';
import { canPerform } from './predicates';

export function validatePlan(
  schedule: PlanWeek[],
  safety: SafetyContext,
  profile: FitnessProfile,
  catalog: readonly Exercise[],
): { schedule: PlanWeek[]; report: QualityReport } {
  const issues: QualityIssue[] = [];
  const byId = new Map(catalog.map((exercise) => [exercise.id, exercise]));
  const band = VOLUME_BY_EXPERIENCE[profile.experienceLevel];

  for (const week of schedule) {
    for (const day of week.days) {
      if (day.exercises.length === 0 && day.cardio.length === 0) {
        issues.push({
          code: 'empty_day',
          detail: `week ${week.weekIndex} day ${day.dayIndex} has no work`,
          weekIndex: week.weekIndex,
          dayIndex: day.dayIndex,
        });
      }
      for (const rx of day.exercises) {
        const exercise = byId.get(rx.exerciseId);
        if (
          exercise &&
          exercise.contraindicationTags.some((tag) => safety.excludedTags.includes(tag))
        ) {
          issues.push({
            code: 'safety_violation',
            detail: `${rx.exerciseSlug} violates an active safety exclusion`,
            weekIndex: week.weekIndex,
            dayIndex: day.dayIndex,
          });
        }
        if (exercise && !canPerform(exercise.equipment, profile.availableEquipment)) {
          issues.push({
            code: 'equipment_infeasible',
            detail: `${rx.exerciseSlug} is not performable with available equipment`,
            weekIndex: week.weekIndex,
            dayIndex: day.dayIndex,
          });
        }
        if (
          rx.repRange[0] < 1 ||
          rx.repRange[1] < rx.repRange[0] ||
          rx.restSeconds < 0 ||
          rx.targetRIR < 0 ||
          rx.sets < 1
        ) {
          issues.push({
            code: 'invalid_prescription',
            detail: `${rx.exerciseSlug} has an invalid prescription`,
            weekIndex: week.weekIndex,
            dayIndex: day.dayIndex,
          });
        }
      }
    }
  }

  // Weekly volume cap check on the base week (week 0), by primary muscle.
  const baseWeek = schedule[0];
  if (baseWeek) {
    const weekly = new Map<string, number>();
    for (const day of baseWeek.days) {
      for (const rx of day.exercises) {
        const muscle = byId.get(rx.exerciseId)?.primaryMuscles[0];
        if (muscle) weekly.set(muscle, (weekly.get(muscle) ?? 0) + rx.sets);
      }
    }
    for (const [muscle, sets] of weekly) {
      if (sets > band.max) {
        issues.push({
          code: 'volume_out_of_band',
          detail: `${muscle} weekly sets ${sets} exceed the experience cap ${band.max}`,
          weekIndex: 0,
        });
      }
    }
  }

  return { schedule, report: { ok: issues.length === 0, repaired: false, issues } };
}
