import { describe, expect, it } from 'vitest';
import { buildSafetyContext } from '../engines/safety-rule-engine';
import { distributeVolume } from '../engines/volume-engine';
import { selectExercises } from '../engines/exercise-selection-engine';
import { CATALOG, UPPER_LOWER_4DAY, FULL_BODY_3DAY, makeProfile } from './fixtures';

function pick(profileOverrides = {}, template = UPPER_LOWER_4DAY, days = 4) {
  const profile = makeProfile(profileOverrides);
  const volume = distributeVolume(template, days, profile);
  const safety = buildSafetyContext(profile);
  return selectExercises(volume.days, CATALOG, profile, safety);
}

describe('ExerciseSelectionEngine', () => {
  it('only picks equipment-feasible exercises for bodyweight-only users', () => {
    const profile = makeProfile({ availableEquipment: ['bodyweight'] });
    const result = pick({ availableEquipment: ['bodyweight'] }, FULL_BODY_3DAY, 3);
    for (const day of result.days) {
      for (const p of day.picks) {
        expect(p.exercise.equipment.length === 0).toBe(true);
      }
    }
    void profile;
  });

  it('records a dropped slot when no equipment-feasible match exists', () => {
    // Bodyweight-only cannot fill a vertical_pull slot (chin-up needs a bar).
    const result = pick({ availableEquipment: ['bodyweight'] }, UPPER_LOWER_4DAY, 4);
    expect(result.dropped.some((d) => d.movementPattern === 'vertical_pull')).toBe(true);
  });

  it('never selects a safety-excluded exercise', () => {
    const result = pick({ contraindications: ['injury:back'] });
    const slugs = result.days.flatMap((d) => d.picks.map((p) => p.exercise.slug));
    expect(slugs).not.toContain('barbell-deadlift');
    expect(slugs).not.toContain('barbell-back-squat');
  });

  it('adds cardio blocks for fat-loss goals', () => {
    const result = pick({ primaryGoal: 'lose_weight' });
    const cardioCount = result.days.filter((d) => d.cardio.length > 0).length;
    expect(cardioCount).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    expect(pick()).toEqual(pick());
  });
});
