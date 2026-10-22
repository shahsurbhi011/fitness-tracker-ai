import { describe, expect, it, vi } from 'vitest';
import type { WorkoutPlan } from '@fitness/types';
import { MESOCYCLE_WEEKS } from '@fitness/config';
import { createWorkoutService } from '../../services/workout-service';
import type { AssessmentService } from '../../services/assessment-service';
import type { ExerciseRepository } from '../../repositories/exercise-repository';
import type { WorkoutPlanRepository } from '../../repositories/workout-plan-repository';
import type { WorkoutSessionRepository } from '../../repositories/workout-session-repository';
import { createDeterministicWorkoutGenerator } from '../deterministic-workout-generator';
import { ApiException } from '../../http/errors';
import { CATALOG, TEMPLATES, makeProfile } from './fixtures';

const plan: WorkoutPlan = {
  id: 'plan-1',
  status: 'active',
  currentVersion: 1,
  goal: 'build_muscle',
  splitType: 'upper_lower',
  weeks: MESOCYCLE_WEEKS,
  profileVersionRef: '1.0',
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  deletedAt: null,
};

function build(
  overrides: {
    getLatest?: AssessmentService['getLatest'];
    generate?: WorkoutPlanRepository['generate'];
  } = {},
) {
  const assessment = {
    getLatest:
      overrides.getLatest ??
      vi.fn(async () => ({ assessment: {} as never, profile: makeProfile() })),
  } as unknown as AssessmentService;

  const exerciseRepo = {
    getAll: vi.fn(async () => CATALOG),
    list: vi.fn(async () => ({ exercises: CATALOG, nextCursor: null })),
  } as unknown as ExerciseRepository;

  const generateSpy = overrides.generate ?? vi.fn(async () => plan);
  const planRepo = {
    listTemplates: vi.fn(async () => TEMPLATES),
    getOwnPlan: vi.fn(async () => plan),
    getById: vi.fn(async () => plan),
    getLatestVersion: vi.fn(async () => ({
      version: 1,
      createdAt: plan.updatedAt,
      generatorId: 'deterministic@1',
      goal: 'build_muscle',
      splitType: 'upper_lower',
      weeks: MESOCYCLE_WEEKS,
      schedule: [],
      safety: {
        requiresMedicalClearance: false,
        appliedIntensityLevel: 'moderate',
        excludedContraindications: [],
        disclaimerId: 'x',
      },
    })),
    listVersions: vi.fn(async () => ({ versions: [], nextCursor: null })),
    generate: generateSpy,
  } as unknown as WorkoutPlanRepository;

  const sessionRepo = {
    listForWeek: vi.fn(async () => []),
    firstScheduledWeek: vi.fn(async () => 0),
    complete: vi.fn(async () => ({
      id: 's1',
      planId: 'plan-1',
      planVersion: 1,
      weekIndex: 0,
      dayIndex: 0,
      status: 'completed',
      completedAt: 'now',
    })),
  } as unknown as WorkoutSessionRepository;

  const service = createWorkoutService(
    assessment,
    exerciseRepo,
    planRepo,
    sessionRepo,
    createDeterministicWorkoutGenerator(),
  );
  return { service, planRepo, sessionRepo, generateSpy };
}

describe('WorkoutService', () => {
  it('generates, persists, and materializes one session per training day × week', async () => {
    let capturedSessions: Array<{ weekIndex: number; dayIndex: number }> = [];
    const generate = vi.fn(async (_p, _s, _g, sessions) => {
      capturedSessions = sessions;
      return plan;
    }) as unknown as WorkoutPlanRepository['generate'];

    const { service } = build({ generate });
    const result = await service.generate();

    expect(result.plan.id).toBe('plan-1');
    expect(result.version.version).toBe(1);
    expect(result.currentWeekIndex).toBe(0); // server-authoritative (decision #3)
    // intermediate × 4 → Upper/Lower 4 days × 4 weeks = 16 sessions.
    expect(capturedSessions).toHaveLength(4 * MESOCYCLE_WEEKS);
  });

  it('returns NOT_FOUND when there is no submitted assessment', async () => {
    const getLatest = vi.fn(async () => {
      throw new ApiException('NOT_FOUND', 404, 'none');
    }) as unknown as AssessmentService['getLatest'];
    const { service } = build({ getLatest });

    await expect(service.generate()).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('lists sessions for the current plan and week', async () => {
    const { service, sessionRepo } = build();
    await service.getSessions(0);
    expect(sessionRepo.listForWeek).toHaveBeenCalledWith('plan-1', 1, 0); // (planId, version, week)
  });

  it('completes a session', async () => {
    const { service } = build();
    const { session } = await service.completeSession('s1', 'completed');
    expect(session.status).toBe('completed');
  });
});
