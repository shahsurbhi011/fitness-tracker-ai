/**
 * ExerciseSelectionEngine (Packet 004 §16.4). Pure. Fills each resolved slot
 * from the catalog filtered by equipment + SafetyContext exclusions, matching
 * pattern/muscle/role with deterministic ordering. Substitution = re-selection.
 * Empty slots are dropped and recorded (never fatal). Adds cardio blocks for
 * endurance / fat-loss goals.
 */
import type { CardioPrescription, Exercise, FitnessProfile } from '@fitness/types';
import { CARDIO_DEFAULTS, GOAL_PRESCRIPTIONS } from '@fitness/config';
import type { DroppedSlotRecord, ResolvedDay, SelectionResult } from '../types';
import { canPerform, isSafetyExcluded, matchesMuscles } from './predicates';
import type { SafetyContext } from '@fitness/types';

const DIFFICULTY_RANK: Record<Exercise['difficulty'], number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

// Experience → highest exercise difficulty allowed. Only 'advanced' movements
// are gated to advanced users; everyone else may use beginner + intermediate.
const EXPERIENCE_CEILING: Record<FitnessProfile['experienceLevel'], number> = {
  beginner: 1,
  novice: 1,
  intermediate: 1,
  advanced: 2,
};

function selectForSlot(
  slot: ResolvedDay['slots'][number],
  catalog: readonly Exercise[],
  profile: FitnessProfile,
  safety: SafetyContext,
  usedIds: Set<string>,
): Exercise | null {
  const ceiling = EXPERIENCE_CEILING[profile.experienceLevel];

  const eligible = catalog
    .filter(
      (exercise) =>
        exercise.movementPattern === slot.movementPattern &&
        DIFFICULTY_RANK[exercise.difficulty] <= ceiling &&
        canPerform(exercise.equipment, profile.availableEquipment) &&
        !isSafetyExcluded(exercise, safety) &&
        matchesMuscles(exercise, slot.targetMuscles, slot.role),
    )
    .sort((a, b) => {
      // Primary slots prefer compound movements.
      if (slot.role === 'primary') {
        const compoundA = a.mechanics === 'compound' ? 0 : 1;
        const compoundB = b.mechanics === 'compound' ? 0 : 1;
        if (compoundA !== compoundB) return compoundA - compoundB;
      }
      const diff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
      if (diff !== 0) return diff;
      return a.slug.localeCompare(b.slug);
    });

  if (eligible.length === 0) return null;
  // Prefer an unused exercise within the day; fall back to the first eligible.
  return eligible.find((exercise) => !usedIds.has(exercise.id)) ?? eligible[0] ?? null;
}

export function selectExercises(
  resolvedDays: ResolvedDay[],
  catalog: readonly Exercise[],
  profile: FitnessProfile,
  safety: SafetyContext,
): SelectionResult {
  const dropped: DroppedSlotRecord[] = [];
  const goalCardio = GOAL_PRESCRIPTIONS[profile.primaryGoal].cardio;
  const cardioDays =
    goalCardio === 'optional' ? 0 : Math.min(goalCardio.timesPerWeekMin, resolvedDays.length);

  const days = resolvedDays.map((day, index) => {
    const usedIds = new Set<string>();
    const picks: SelectionResult['days'][number]['picks'] = [];

    for (const slot of day.slots) {
      const exercise = selectForSlot(slot, catalog, profile, safety, usedIds);
      if (!exercise) {
        dropped.push({
          dayIndex: day.dayIndex,
          movementPattern: slot.movementPattern,
          targetMuscles: slot.targetMuscles,
          reason: 'no_match',
        });
        continue;
      }
      usedIds.add(exercise.id);
      picks.push({ exercise, sets: slot.setCount });
    }

    const cardio: CardioPrescription[] =
      index < cardioDays
        ? [
            {
              modality: 'user_choice',
              minutes: CARDIO_DEFAULTS.minutes,
              intensity: CARDIO_DEFAULTS.intensity,
            },
          ]
        : [];

    return { dayIndex: day.dayIndex, label: day.label, picks, cardio };
  });

  return { days, dropped };
}
