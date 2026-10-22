/**
 * IntensityEngine (Packet 004 §16.6). Pure. Assigns reps/rest/RIR per goal ×
 * experience and applies the SafetyContext intensity cap. Loads are never
 * absolute (RIR-based — PD-PR-02). Cap precedence: the cap always wins (e.g. a
 * `low` cap raises the RIR floor to ≥3 even for hypertrophy).
 */
import type {
  ExercisePrescription,
  FitnessProfile,
  PlanDay,
  RecommendedIntensity,
} from '@fitness/types';
import { GOAL_PRESCRIPTIONS, INTENSITY_CAPS } from '@fitness/config';
import type { SelectedDay } from '../types';

export function applyIntensity(
  days: SelectedDay[],
  profile: FitnessProfile,
  cap: RecommendedIntensity,
): PlanDay[] {
  const prescription = GOAL_PRESCRIPTIONS[profile.primaryGoal];
  const capRule = INTENSITY_CAPS[cap];

  const repRange: [number, number] = [prescription.reps[0], prescription.reps[1]];
  const restSeconds = prescription.restSeconds[0];
  const baseRIR = prescription.targetRIR[0];
  const targetRIR = Math.max(baseRIR, capRule.minRIR); // cap wins

  return days.map((day) => ({
    dayIndex: day.dayIndex,
    label: day.label,
    exercises: day.picks.map((pick): ExercisePrescription => ({
      exerciseId: pick.exercise.id,
      exerciseSlug: pick.exercise.slug,
      name: pick.exercise.name,
      sets: pick.sets,
      repRange,
      restSeconds,
      targetRIR,
    })),
    cardio: day.cardio,
    warmup: [],
    cooldown: [],
  }));
}
