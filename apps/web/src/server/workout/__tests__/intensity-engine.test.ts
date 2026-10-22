import { describe, expect, it } from 'vitest';
import { applyIntensity } from '../engines/intensity-engine';
import type { SelectedDay } from '../types';
import { CATALOG, makeProfile } from './fixtures';

const pushUp = CATALOG.find((e) => e.slug === 'push-up')!;
const days: SelectedDay[] = [
  { dayIndex: 0, label: 'D0', picks: [{ exercise: pushUp, sets: 3 }], cardio: [] },
];

describe('IntensityEngine', () => {
  it('applies goal-based reps/rest for build_muscle', () => {
    const day = applyIntensity(days, makeProfile({ primaryGoal: 'build_muscle' }), 'moderate')[0]!;
    expect(day.exercises[0]!.repRange).toEqual([8, 12]);
  });

  it('applies the moderate cap floor (RIR ≥ 2)', () => {
    const day = applyIntensity(days, makeProfile({ primaryGoal: 'build_muscle' }), 'moderate')[0]!;
    expect(day.exercises[0]!.targetRIR).toBeGreaterThanOrEqual(2);
  });

  it('lets the low cap win even for hypertrophy (RIR ≥ 3)', () => {
    const day = applyIntensity(days, makeProfile({ primaryGoal: 'build_muscle' }), 'low')[0]!;
    expect(day.exercises[0]!.targetRIR).toBeGreaterThanOrEqual(3);
  });

  it('never prescribes absolute loads (RIR-based only)', () => {
    const day = applyIntensity(days, makeProfile(), 'high')[0]!;
    expect(day.exercises[0]).not.toHaveProperty('weightKg');
    expect(day.exercises[0]!.sets).toBe(3);
  });
});
