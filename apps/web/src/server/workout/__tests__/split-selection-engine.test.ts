import { describe, expect, it } from 'vitest';
import { selectSplit } from '../engines/split-selection-engine';
import { TEMPLATES, makeProfile } from './fixtures';

describe('SplitSelectionEngine', () => {
  it('maps intermediate × 4 days to Upper/Lower', () => {
    const result = selectSplit(
      makeProfile({ experienceLevel: 'intermediate', trainingFrequencyPerWeek: 4 }),
      TEMPLATES,
    );
    expect(result.splitType).toBe('upper_lower');
    expect(result.template.slug).toBe('upper-lower-4day');
    expect(result.effectiveDays).toBe(4);
  });

  it('maps beginner × 6 days to Push/Pull/Legs', () => {
    const result = selectSplit(
      makeProfile({ experienceLevel: 'beginner', trainingFrequencyPerWeek: 6 }),
      TEMPLATES,
    );
    expect(result.splitType).toBe('push_pull_legs');
    expect(result.effectiveDays).toBe(6);
  });

  it('uses nearest-template fallback for advanced × 3 (Upper/Lower with 3 effective days)', () => {
    const result = selectSplit(
      makeProfile({ experienceLevel: 'advanced', trainingFrequencyPerWeek: 3 }),
      TEMPLATES,
    );
    expect(result.splitType).toBe('upper_lower');
    expect(result.template.slug).toBe('upper-lower-4day');
    expect(result.effectiveDays).toBe(3);
  });

  it('caps a low frequency to full body with 1 effective day', () => {
    const result = selectSplit(
      makeProfile({ experienceLevel: 'beginner', trainingFrequencyPerWeek: 1 }),
      TEMPLATES,
    );
    expect(result.splitType).toBe('full_body');
    expect(result.effectiveDays).toBe(1);
  });

  it('throws when no templates are available', () => {
    expect(() => selectSplit(makeProfile(), [])).toThrow();
  });

  it('is deterministic', () => {
    const a = selectSplit(makeProfile(), TEMPLATES);
    const b = selectSplit(makeProfile(), TEMPLATES);
    expect(a.template.slug).toBe(b.template.slug);
  });
});
