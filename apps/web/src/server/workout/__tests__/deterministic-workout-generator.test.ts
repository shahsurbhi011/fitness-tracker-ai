import { describe, expect, it } from 'vitest';
import { MESOCYCLE_WEEKS } from '@fitness/config';
import { createDeterministicWorkoutGenerator } from '../deterministic-workout-generator';
import { CATALOG, UPPER_LOWER_4DAY, makeProfile } from './fixtures';

const generator = createDeterministicWorkoutGenerator();

describe('DeterministicWorkoutGenerator', () => {
  it('produces a full mesocycle version from a FitnessProfile', () => {
    const version = generator.generate({
      profile: makeProfile(),
      catalog: CATALOG,
      template: UPPER_LOWER_4DAY,
    });
    expect(version.weeks).toBe(MESOCYCLE_WEEKS);
    expect(version.schedule).toHaveLength(MESOCYCLE_WEEKS);
    expect(version.generatorId).toBe('deterministic@1');
    expect(version.goal).toBe('build_muscle');
  });

  it('is deterministic — identical inputs ⇒ identical output', () => {
    const a = generator.generate({
      profile: makeProfile(),
      catalog: CATALOG,
      template: UPPER_LOWER_4DAY,
    });
    const b = generator.generate({
      profile: makeProfile(),
      catalog: CATALOG,
      template: UPPER_LOWER_4DAY,
    });
    expect(a).toEqual(b);
  });

  it('applies the safety override for medical clearance (low intensity, no excluded exercise)', () => {
    const profile = makeProfile({
      experienceLevel: 'advanced',
      requiresMedicalClearance: true,
      contraindications: ['condition:hypertension', 'injury:back'],
      recommendedIntensity: 'high',
    });
    const version = generator.generate({ profile, catalog: CATALOG, template: UPPER_LOWER_4DAY });

    expect(version.safety.requiresMedicalClearance).toBe(true);
    expect(version.safety.appliedIntensityLevel).toBe('low');

    const excluded = new Set(['barbell-deadlift', 'barbell-overhead-press']);
    for (const w of version.schedule) {
      for (const d of w.days) {
        for (const rx of d.exercises) {
          expect(excluded.has(rx.exerciseSlug)).toBe(false);
          expect(rx.targetRIR).toBeGreaterThanOrEqual(3); // low cap floor, non-deload & deload
        }
      }
    }
  });

  it('includes cardio blocks for endurance goals', () => {
    const version = generator.generate({
      profile: makeProfile({ primaryGoal: 'improve_endurance' }),
      catalog: CATALOG,
      template: UPPER_LOWER_4DAY,
    });
    const hasCardio = version.schedule[0]!.days.some((d) => d.cardio.length > 0);
    expect(hasCardio).toBe(true);
  });

  it('attaches warm-up and cooldown to every day', () => {
    const version = generator.generate({
      profile: makeProfile(),
      catalog: CATALOG,
      template: UPPER_LOWER_4DAY,
    });
    for (const w of version.schedule)
      for (const d of w.days) {
        expect(d.warmup.length).toBeGreaterThan(0);
        expect(d.cooldown.length).toBeGreaterThan(0);
      }
  });
});
