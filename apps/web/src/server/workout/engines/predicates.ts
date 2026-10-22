/**
 * Pure predicate helpers shared by the selection, safety, and quality engines
 * (Packet 004 §16.4/§22/§16.7). No I/O, no side effects.
 */
import type { Equipment, Exercise, MuscleGroup, SafetyContext, SlotRole } from '@fitness/types';

/** True when an exercise is performable with the available equipment (§16.4). */
export function canPerform(
  equipment: readonly Equipment[],
  available: readonly Equipment[],
): boolean {
  if (equipment.length === 0) return true; // bodyweight always allowed
  if (available.includes('full_gym')) return true; // full gym ⇒ all
  return equipment.every((item) => available.includes(item));
}

/** True when an exercise is excluded by the active SafetyContext (§22.2). */
export function isSafetyExcluded(exercise: Exercise, safety: SafetyContext): boolean {
  if (exercise.contraindicationTags.some((tag) => safety.excludedTags.includes(tag))) return true;
  if (safety.excludedPatterns.includes(exercise.movementPattern)) return true;
  return false;
}

/** True when an exercise trains the slot's target muscles for the given role (§16.4). */
export function matchesMuscles(
  exercise: Exercise,
  target: readonly MuscleGroup[],
  role: SlotRole,
): boolean {
  const primary = exercise.primaryMuscles.some((muscle) => target.includes(muscle));
  if (role === 'primary') return primary;
  return primary || exercise.secondaryMuscles.some((muscle) => target.includes(muscle));
}
