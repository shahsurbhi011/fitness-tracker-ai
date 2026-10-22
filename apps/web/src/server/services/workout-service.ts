/**
 * WorkoutService (Packet 004 §27). Orchestrates deterministic generation and the
 * workout lifecycle. Consumes ONLY the FitnessProfile (via AssessmentService),
 * never AssessmentAnswers. Runs Eligibility + SplitSelection at the boundary,
 * invokes the pure generator, and persists atomically via the RPC. Contains no
 * generation logic itself (that lives in the pure engines/generator).
 */
import type {
  Exercise,
  WorkoutGenerator,
  WorkoutPlan,
  WorkoutPlanVersion,
  WorkoutSession,
} from '@fitness/types';
import type { ExerciseListQuery } from '@fitness/validation';
import { WORKOUT_GENERATOR_ID } from '@fitness/config';
import { errors } from '../http/errors';
import type { AssessmentService } from './assessment-service';
import type { ExercisePage, ExerciseRepository } from '../repositories/exercise-repository';
import type { VersionPage, WorkoutPlanRepository } from '../repositories/workout-plan-repository';
import type { WorkoutSessionRepository } from '../repositories/workout-session-repository';
import { evaluateEligibility, normalizeProfile } from '../workout/engines/eligibility-rule-engine';
import { selectSplit } from '../workout/engines/split-selection-engine';

export interface GenerateResult {
  plan: WorkoutPlan;
  version: WorkoutPlanVersion;
  /** Server-authoritative current week (Phase 3 decision #3): lowest week index
   * with a `scheduled` session, else 0. The UI never computes this. */
  currentWeekIndex: number;
}

export interface WorkoutService {
  generate(): Promise<GenerateResult>;
  getLatest(): Promise<GenerateResult>;
  getPlanById(id: string): Promise<{ plan: WorkoutPlan }>;
  getHistory(limit: number, cursor: number | null): Promise<VersionPage>;
  getSessions(weekIndex: number): Promise<{ sessions: WorkoutSession[] }>;
  completeSession(
    id: string,
    status: 'completed' | 'skipped',
  ): Promise<{ session: WorkoutSession }>;
  listExercises(filter: ExerciseListQuery): Promise<ExercisePage>;
}

export function createWorkoutService(
  assessment: AssessmentService,
  exerciseRepository: ExerciseRepository,
  planRepository: WorkoutPlanRepository,
  sessionRepository: WorkoutSessionRepository,
  generator: WorkoutGenerator,
): WorkoutService {
  return {
    async generate() {
      // Profile only (never AssessmentAnswers). getLatest throws NOT_FOUND if none.
      let profile;
      try {
        ({ profile } = await assessment.getLatest());
      } catch {
        throw errors.notFound('Complete your assessment to generate a workout plan.');
      }

      const normalized = normalizeProfile(profile).profile;
      const eligibility = evaluateEligibility(normalized);
      if (!eligibility.eligible) {
        throw errors.notFound('Complete your assessment to generate a workout plan.');
      }

      const templates = await planRepository.listTemplates();
      const { template } = selectSplit(normalized, templates);
      const catalog: Exercise[] = await exerciseRepository.getAll();

      const version = generator.generate({ profile: normalized, catalog, template });

      const sessions = version.schedule.flatMap((week) =>
        week.days.map((day) => ({ weekIndex: week.weekIndex, dayIndex: day.dayIndex })),
      );

      const plan = await planRepository.generate(
        {
          goal: version.goal,
          splitType: version.splitType,
          weeks: version.weeks,
          profileVersionRef: normalized.profileVersion,
        },
        version,
        WORKOUT_GENERATOR_ID,
        sessions,
      );

      // Overlay the authoritative version number + timestamp from the persisted row.
      const currentWeekIndex =
        (await sessionRepository.firstScheduledWeek(plan.id, plan.currentVersion)) ?? 0;
      return {
        plan,
        version: { ...version, version: plan.currentVersion, createdAt: plan.updatedAt },
        currentWeekIndex,
      };
    },

    async getLatest() {
      const plan = await planRepository.getOwnPlan();
      const version = await planRepository.getLatestVersion();
      if (!plan || !version) throw errors.notFound('No workout plan found.');
      const currentWeekIndex =
        (await sessionRepository.firstScheduledWeek(plan.id, plan.currentVersion)) ?? 0;
      return { plan, version, currentWeekIndex };
    },

    async getPlanById(id) {
      const plan = await planRepository.getById(id);
      if (!plan) throw errors.notFound('Workout plan not found.');
      return { plan };
    },

    async getHistory(limit, cursor) {
      return planRepository.listVersions(limit, cursor);
    },

    async getSessions(weekIndex) {
      const plan = await planRepository.getOwnPlan();
      if (!plan) throw errors.notFound('No workout plan found.');
      const sessions = await sessionRepository.listForWeek(plan.id, plan.currentVersion, weekIndex);
      return { sessions };
    },

    async completeSession(id, status) {
      const session = await sessionRepository.complete(id, status);
      return { session };
    },

    async listExercises(filter) {
      return exerciseRepository.list(filter);
    },
  };
}
