import { describe, expect, it } from 'vitest';
import type { WorkoutSession } from '@fitness/types';
import { dayStatus, findDay, findSession, label, prescriptionSummary } from '../selectors';
import { sampleVersion } from './test-utils';

const sessions: WorkoutSession[] = [
  {
    id: 's1',
    planId: 'p',
    planVersion: 1,
    weekIndex: 0,
    dayIndex: 0,
    status: 'completed',
    completedAt: 'x',
  },
  {
    id: 's2',
    planId: 'p',
    planVersion: 1,
    weekIndex: 0,
    dayIndex: 1,
    status: 'scheduled',
    completedAt: null,
  },
];

describe('workout selectors', () => {
  it('labels enum values', () => {
    expect(label('push_pull_legs')).toBe('Push Pull Legs');
    expect(label('build_muscle')).toBe('Build Muscle');
  });

  it('finds a session by coordinate', () => {
    expect(findSession(sessions, 0, 0)?.id).toBe('s1');
    expect(findSession(sessions, 9, 9)).toBeNull();
  });

  it('reports day status', () => {
    expect(dayStatus(sessions, 0, 0)).toBe('completed');
    expect(dayStatus(sessions, 0, 1)).toBe('scheduled');
    expect(dayStatus(sessions, 0, 5)).toBeNull();
  });

  it('resolves a plan day from the schedule', () => {
    expect(findDay(sampleVersion.schedule, 0, 0)?.label).toBe('Upper A');
    expect(findDay(sampleVersion.schedule, 3, 0)).toBeNull();
  });

  it('formats a prescription summary', () => {
    expect(prescriptionSummary({ sets: 3, repRange: [8, 12], restSeconds: 60, targetRIR: 2 })).toBe(
      '3 × 8–12 @ RIR 2 · rest 60s',
    );
  });
});
