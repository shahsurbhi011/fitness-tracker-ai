/**
 * SplitSelectionEngine (Packet 004 §16.3, §16.8). Pure. Maps
 * (frequency × experience) → canonical SplitType, then resolves a concrete base
 * template via deterministic nearest-template fallback against the seeded
 * catalog (approved decision: keep the existing template catalog).
 */
import type { FitnessProfile, WorkoutTemplate } from '@fitness/types';
import { MAX_TRAINING_DAYS, SPLIT_SELECTION, frequencyBand } from '@fitness/config';
import type { SplitSelection } from '../types';

const bySlug = (a: WorkoutTemplate, b: WorkoutTemplate) => a.slug.localeCompare(b.slug);

export function selectSplit(
  profile: FitnessProfile,
  templates: readonly WorkoutTemplate[],
): SplitSelection {
  if (templates.length === 0) {
    throw new Error('No workout templates available for split selection.');
  }

  const band = frequencyBand(profile.trainingFrequencyPerWeek);
  const splitType = SPLIT_SELECTION[profile.experienceLevel][band];
  const desiredDays = Math.min(profile.trainingFrequencyPerWeek, MAX_TRAINING_DAYS);

  const candidates = templates.filter((template) => template.splitType === splitType);

  if (candidates.length === 0) {
    // No template for the mapped split — deterministic fallback to the smallest
    // available template overall (nearest by days, tie by slug).
    const fallback = [...templates].sort(
      (a, b) => a.daysPerWeek - b.daysPerWeek || bySlug(a, b),
    )[0];
    if (!fallback) throw new Error('No workout templates available for split selection.');
    return {
      splitType: fallback.splitType,
      template: fallback,
      effectiveDays: Math.max(1, Math.min(desiredDays, fallback.daysPerWeek)),
    };
  }

  // Nearest-template fallback: prefer the largest daysPerWeek ≤ desiredDays;
  // otherwise the smallest available. Deterministic tie-break by slug.
  const feasible = candidates
    .filter((template) => template.daysPerWeek <= desiredDays)
    .sort((a, b) => b.daysPerWeek - a.daysPerWeek || bySlug(a, b));
  const smallest = [...candidates].sort((a, b) => a.daysPerWeek - b.daysPerWeek || bySlug(a, b));
  const chosen = feasible[0] ?? smallest[0];
  if (!chosen) throw new Error('No workout templates available for split selection.');

  return {
    splitType,
    template: chosen,
    effectiveDays: Math.max(1, Math.min(desiredDays, chosen.daysPerWeek)),
  };
}
