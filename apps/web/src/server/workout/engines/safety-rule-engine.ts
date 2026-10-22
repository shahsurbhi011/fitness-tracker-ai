/**
 * SafetyRuleEngine (Packet 004 §22). Two pure entry points:
 *  - buildSafetyContext (pre-pass, step 2): derives the immutable SafetyContext
 *    from the profile so downstream engines filter correctly.
 *  - enforceSafety (late pass, step 8): AUTHORITATIVE — re-applies exclusions and
 *    the intensity cap to the assembled plan; produces the PlanSafetySummary.
 * Safety derives ONLY from FitnessProfile and is non-overridable by later steps.
 */
import type {
  Exercise,
  FitnessProfile,
  PlanDay,
  PlanSafetySummary,
  SafetyContext,
} from '@fitness/types';
import { INTENSITY_CAPS, WORKOUT_DISCLAIMER_ID } from '@fitness/config';
import type { DroppedSlotRecord } from '../types';
import { isSafetyExcluded } from './predicates';

/** Pre-pass (step 2): build the SafetyContext from the profile. */
export function buildSafetyContext(profile: FitnessProfile): SafetyContext {
  const requiresClearance = profile.requiresMedicalClearance === true;
  // Clearance forces the low cap regardless of the derived recommendedIntensity.
  const intensityCap = requiresClearance ? 'low' : profile.recommendedIntensity;
  const excludedTags = [...(profile.contraindications ?? [])].sort();
  // v1: tag-based exclusion is authoritative; pattern-level exclusion reserved.
  return { excludedTags, excludedPatterns: [], intensityCap, requiresClearance };
}

/** Late enforcement (step 8): authoritative exclusion + cap application + summary. */
export function enforceSafety(
  days: PlanDay[],
  safety: SafetyContext,
  catalog: readonly Exercise[],
): { days: PlanDay[]; summary: PlanSafetySummary; dropped: DroppedSlotRecord[] } {
  const byId = new Map(catalog.map((exercise) => [exercise.id, exercise]));
  const cap = INTENSITY_CAPS[safety.intensityCap];
  const dropped: DroppedSlotRecord[] = [];

  const enforcedDays = days.map((day) => {
    const exercises = day.exercises
      .filter((rx) => {
        const exercise = byId.get(rx.exerciseId);
        if (exercise && isSafetyExcluded(exercise, safety)) {
          dropped.push({
            dayIndex: day.dayIndex,
            movementPattern: exercise.movementPattern,
            targetMuscles: exercise.primaryMuscles,
            reason: 'safety_excluded',
          });
          return false;
        }
        return true;
      })
      // Cap: never allow a target RIR below the floor (cap always wins).
      .map((rx) => ({ ...rx, targetRIR: Math.max(rx.targetRIR, cap.minRIR) }));
    return { ...day, exercises };
  });

  const summary: PlanSafetySummary = {
    requiresMedicalClearance: safety.requiresClearance,
    appliedIntensityLevel: safety.intensityCap,
    excludedContraindications: safety.excludedTags,
    disclaimerId: WORKOUT_DISCLAIMER_ID,
  };

  return { days: enforcedDays, summary, dropped };
}
