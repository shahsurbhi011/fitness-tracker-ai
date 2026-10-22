import { describe, expect, it } from 'vitest';
import { VOLUME_BY_EXPERIENCE } from '@fitness/config';
import { distributeVolume } from '../engines/volume-engine';
import { UPPER_LOWER_4DAY, makeProfile } from './fixtures';

describe('VolumeEngine', () => {
  it('keeps weekly volume per muscle within the experience cap', () => {
    const profile = makeProfile({ experienceLevel: 'intermediate' });
    const plan = distributeVolume(UPPER_LOWER_4DAY, 4, profile);
    const cap = VOLUME_BY_EXPERIENCE.intermediate.max;
    for (const sets of Object.values(plan.weeklyByMuscle)) {
      expect(sets as number).toBeLessThanOrEqual(cap);
    }
  });

  it('raises trained muscles toward the band minimum', () => {
    const profile = makeProfile({ experienceLevel: 'intermediate' });
    const plan = distributeVolume(UPPER_LOWER_4DAY, 4, profile);
    // chest is trained on two upper days → should reach the band minimum.
    expect(plan.weeklyByMuscle.chest ?? 0).toBeGreaterThanOrEqual(
      VOLUME_BY_EXPERIENCE.intermediate.min,
    );
  });

  it('assigns a positive set count to every slot', () => {
    const plan = distributeVolume(UPPER_LOWER_4DAY, 4, makeProfile());
    for (const day of plan.days)
      for (const slot of day.slots) expect(slot.setCount).toBeGreaterThanOrEqual(1);
  });

  it('is deterministic', () => {
    const a = distributeVolume(UPPER_LOWER_4DAY, 4, makeProfile());
    const b = distributeVolume(UPPER_LOWER_4DAY, 4, makeProfile());
    expect(a).toEqual(b);
  });

  it('scales the cap with experience (advanced ≥ beginner)', () => {
    const beginner = distributeVolume(
      UPPER_LOWER_4DAY,
      4,
      makeProfile({ experienceLevel: 'beginner' }),
    );
    const advanced = distributeVolume(
      UPPER_LOWER_4DAY,
      4,
      makeProfile({ experienceLevel: 'advanced' }),
    );
    expect(advanced.weeklyByMuscle.chest ?? 0).toBeGreaterThanOrEqual(
      beginner.weeklyByMuscle.chest ?? 0,
    );
  });
});
