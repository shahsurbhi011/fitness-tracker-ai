import { describe, expect, it } from 'vitest';
import type { PlanWeek } from '@fitness/types';
import { buildSafetyContext } from '../engines/safety-rule-engine';
import { validatePlan } from '../engines/workout-quality-engine';
import { CATALOG, makeProfile } from './fixtures';

function week(exerciseId: string, slug: string): PlanWeek {
  return {
    weekIndex: 0,
    isDeload: false,
    days: [
      {
        dayIndex: 0,
        label: 'D0',
        exercises: [
          {
            exerciseId,
            exerciseSlug: slug,
            name: slug,
            sets: 3,
            repRange: [8, 12],
            restSeconds: 90,
            targetRIR: 2,
          },
        ],
        cardio: [],
        warmup: [],
        cooldown: [],
      },
    ],
  };
}

describe('WorkoutQualityEngine', () => {
  it('passes a valid single-exercise plan', () => {
    const safety = buildSafetyContext(makeProfile());
    const { report } = validatePlan(
      [week('id-push-up', 'push-up')],
      safety,
      makeProfile(),
      CATALOG,
    );
    expect(report.ok).toBe(true);
    expect(report.issues).toHaveLength(0);
  });

  it('flags a safety violation (defense in depth)', () => {
    const safety = buildSafetyContext(makeProfile({ contraindications: ['injury:back'] }));
    const { report } = validatePlan(
      [week('id-barbell-deadlift', 'barbell-deadlift')],
      safety,
      makeProfile(),
      CATALOG,
    );
    expect(report.ok).toBe(false);
    expect(report.issues.some((i) => i.code === 'safety_violation')).toBe(true);
  });

  it('flags an empty training day', () => {
    const empty: PlanWeek = {
      weekIndex: 0,
      isDeload: false,
      days: [{ dayIndex: 0, label: 'D0', exercises: [], cardio: [], warmup: [], cooldown: [] }],
    };
    const { report } = validatePlan(
      [empty],
      buildSafetyContext(makeProfile()),
      makeProfile(),
      CATALOG,
    );
    expect(report.issues.some((i) => i.code === 'empty_day')).toBe(true);
  });
});
