import { describe, expect, it } from 'vitest';
import type { PlanDay } from '@fitness/types';
import { expandMesocycle } from '../engines/progression-engine';

const baseDays: PlanDay[] = [
  {
    dayIndex: 0,
    label: 'D0',
    exercises: [
      {
        exerciseId: 'x',
        exerciseSlug: 'x',
        name: 'x',
        sets: 4,
        repRange: [8, 12],
        restSeconds: 90,
        targetRIR: 3,
      },
    ],
    cardio: [],
    warmup: [],
    cooldown: [],
  },
];

describe('ProgressionEngine', () => {
  it('expands into a full mesocycle', () => {
    const weeks = expandMesocycle(baseDays, 4, 3, 'moderate');
    expect(weeks).toHaveLength(4);
    expect(weeks.map((w) => w.weekIndex)).toEqual([0, 1, 2, 3]);
  });

  it('marks and reduces the deload week', () => {
    const weeks = expandMesocycle(baseDays, 4, 3, 'moderate');
    const deload = weeks[3]!;
    expect(deload.isDeload).toBe(true);
    expect(deload.days[0]!.exercises[0]!.sets).toBeLessThan(4);
    expect(deload.days[0]!.exercises[0]!.targetRIR).toBeGreaterThan(3);
  });

  it('never reduces target RIR below the cap floor', () => {
    const weeks = expandMesocycle(baseDays, 4, null, 'low');
    for (const week of weeks) {
      for (const rx of week.days[0]!.exercises) expect(rx.targetRIR).toBeGreaterThanOrEqual(3);
    }
  });

  it('is deterministic', () => {
    expect(expandMesocycle(baseDays, 4, 3, 'moderate')).toEqual(
      expandMesocycle(baseDays, 4, 3, 'moderate'),
    );
  });
});
