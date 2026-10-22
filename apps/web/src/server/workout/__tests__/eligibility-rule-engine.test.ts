import { describe, expect, it } from 'vitest';
import { evaluateEligibility, normalizeProfile } from '../engines/eligibility-rule-engine';
import { makeProfile } from './fixtures';

describe('EligibilityRuleEngine', () => {
  it('is ineligible when there is no profile', () => {
    const result = evaluateEligibility(null);
    expect(result.eligible).toBe(false);
    expect(result.reason).toBe('no_profile');
  });

  it('is eligible for a complete profile', () => {
    const result = evaluateEligibility(makeProfile());
    expect(result.eligible).toBe(true);
    expect(result.reason).toBeNull();
  });

  it('routes clearance profiles instead of blocking them', () => {
    const result = evaluateEligibility(makeProfile({ requiresMedicalClearance: true }));
    expect(result.eligible).toBe(true);
    expect(result.routeToClearance).toBe(true);
  });

  it('defaults frequency 0 to 3 (PD-PZ-02)', () => {
    const { profile, appliedDefaults } = normalizeProfile(
      makeProfile({ trainingFrequencyPerWeek: 0 }),
    );
    expect(profile.trainingFrequencyPerWeek).toBe(3);
    expect(appliedDefaults).toContain('trainingFrequencyPerWeek=3');
  });

  it('defaults empty equipment to bodyweight', () => {
    const { profile, appliedDefaults } = normalizeProfile(makeProfile({ availableEquipment: [] }));
    expect(profile.availableEquipment).toEqual(['bodyweight']);
    expect(appliedDefaults).toContain('availableEquipment=[bodyweight]');
  });

  it('is deterministic (same input ⇒ same defaults)', () => {
    const a = normalizeProfile(makeProfile({ trainingFrequencyPerWeek: 0 }));
    const b = normalizeProfile(makeProfile({ trainingFrequencyPerWeek: 0 }));
    expect(a).toEqual(b);
  });
});
