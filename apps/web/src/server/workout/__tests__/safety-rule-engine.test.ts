import { describe, expect, it } from 'vitest';
import type { PlanDay } from '@fitness/types';
import { buildSafetyContext, enforceSafety } from '../engines/safety-rule-engine';
import { CATALOG, makeProfile } from './fixtures';

describe('SafetyRuleEngine.buildSafetyContext (pre-pass)', () => {
  it('forces the low cap when medical clearance is required', () => {
    const ctx = buildSafetyContext(
      makeProfile({ requiresMedicalClearance: true, recommendedIntensity: 'high' }),
    );
    expect(ctx.intensityCap).toBe('low');
    expect(ctx.requiresClearance).toBe(true);
  });

  it('passes through the recommended intensity without clearance', () => {
    const ctx = buildSafetyContext(makeProfile({ recommendedIntensity: 'moderate' }));
    expect(ctx.intensityCap).toBe('moderate');
    expect(ctx.requiresClearance).toBe(false);
  });

  it('exposes contraindications as sorted excluded tags', () => {
    const ctx = buildSafetyContext(
      makeProfile({ contraindications: ['injury:back', 'condition:hypertension'] }),
    );
    expect(ctx.excludedTags).toEqual(['condition:hypertension', 'injury:back']);
  });
});

describe('SafetyRuleEngine.enforceSafety (late, authoritative)', () => {
  const cap = buildSafetyContext(makeProfile({ contraindications: ['injury:back'] }));

  const day: PlanDay = {
    dayIndex: 0,
    label: 'D0',
    exercises: [
      {
        exerciseId: 'id-barbell-deadlift',
        exerciseSlug: 'barbell-deadlift',
        name: 'x',
        sets: 3,
        repRange: [8, 12],
        restSeconds: 90,
        targetRIR: 1,
      },
      {
        exerciseId: 'id-push-up',
        exerciseSlug: 'push-up',
        name: 'x',
        sets: 3,
        repRange: [8, 12],
        restSeconds: 90,
        targetRIR: 1,
      },
    ],
    cardio: [],
    warmup: [],
    cooldown: [],
  };

  it('removes exercises whose tags match an active exclusion', () => {
    const result = enforceSafety([day], cap, CATALOG);
    const slugs = result.days[0]!.exercises.map((e) => e.exerciseSlug);
    expect(slugs).not.toContain('barbell-deadlift');
    expect(slugs).toContain('push-up');
    expect(result.dropped.some((d) => d.reason === 'safety_excluded')).toBe(true);
  });

  it('raises target RIR to the cap floor (cap wins)', () => {
    const lowCap = buildSafetyContext(makeProfile({ requiresMedicalClearance: true }));
    const result = enforceSafety([day], lowCap, CATALOG);
    for (const rx of result.days[0]!.exercises) expect(rx.targetRIR).toBeGreaterThanOrEqual(3);
  });

  it('builds a safety summary with the disclaimer id', () => {
    const result = enforceSafety([day], cap, CATALOG);
    expect(result.summary.disclaimerId).toBeTruthy();
    expect(result.summary.appliedIntensityLevel).toBe(cap.intensityCap);
  });
});
