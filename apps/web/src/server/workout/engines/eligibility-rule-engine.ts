/**
 * EligibilityRuleEngine (Packet 004 §23). Pure, profile-only. Decides whether a
 * plan may be generated and applies the PD-PZ-02 defaults for missing optional
 * fields. Business ineligibility is returned as data (never thrown).
 */
import type { FitnessProfile } from '@fitness/types';
import type { EligibilityResult } from '../types';

const DEFAULT_FREQUENCY = 3; // PD-PZ-02: frequency 0 ⇒ 3

/**
 * Deterministically fill missing optional profile fields (PD-PZ-02). Returns a
 * new profile and the list of applied defaults (for logging by the caller).
 */
export function normalizeProfile(profile: FitnessProfile): {
  profile: FitnessProfile;
  appliedDefaults: string[];
} {
  const appliedDefaults: string[] = [];
  let next = profile;

  if (!next.trainingFrequencyPerWeek || next.trainingFrequencyPerWeek < 1) {
    next = { ...next, trainingFrequencyPerWeek: DEFAULT_FREQUENCY };
    appliedDefaults.push('trainingFrequencyPerWeek=3');
  }
  if (!next.availableEquipment || next.availableEquipment.length === 0) {
    next = { ...next, availableEquipment: ['bodyweight'] };
    appliedDefaults.push('availableEquipment=[bodyweight]');
  }
  if (!next.secondaryGoals) {
    next = { ...next, secondaryGoals: [] };
    appliedDefaults.push('secondaryGoals=[]');
  }
  return { profile: next, appliedDefaults };
}

/** Evaluate eligibility (§23). No profile ⇒ ineligible; clearance routes, not blocks. */
export function evaluateEligibility(profile: FitnessProfile | null): EligibilityResult {
  if (!profile) {
    return { eligible: false, reason: 'no_profile', routeToClearance: false, appliedDefaults: [] };
  }
  const { appliedDefaults } = normalizeProfile(profile);
  return {
    eligible: true,
    reason: null,
    routeToClearance: profile.requiresMedicalClearance === true,
    appliedDefaults,
  };
}
