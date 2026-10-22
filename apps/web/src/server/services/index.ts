import type { RequestClient } from '../supabase/client';
import { createSupabaseAuthProvider } from '../providers/supabase-auth-provider';
import { createProfileRepository } from '../repositories/profile-repository';
import { createAssessmentRepository } from '../repositories/assessment-repository';
import { createAuthorizationService } from './authorization-service';
import { createIdentityService } from './identity-service';
import { createProfileService } from './profile-service';
import { createAuthenticationService } from './authentication-service';
import { createSessionService } from './session-service';
import { createAssessmentProfileService } from './assessment-profile-service';
import { createAssessmentValidationService } from './assessment-validation-service';
import { createAssessmentService } from './assessment-service';
import { createExerciseRepository } from '../repositories/exercise-repository';
import { createWorkoutPlanRepository } from '../repositories/workout-plan-repository';
import { createWorkoutSessionRepository } from '../repositories/workout-session-repository';
import { createDeterministicWorkoutGenerator } from '../workout/deterministic-workout-generator';
import { createWorkoutService } from './workout-service';

/**
 * Composition root: wires the provider, repository, and services from a single
 * request-scoped Supabase client. Route handlers depend on this factory, not on
 * the SDK (ADR-002 service-layer boundary).
 */
export function buildServices(client: RequestClient) {
  const provider = createSupabaseAuthProvider(client);
  const profileRepository = createProfileRepository(client);
  const authorization = createAuthorizationService();
  const identity = createIdentityService(profileRepository);
  const profile = createProfileService(profileRepository, authorization);
  const authentication = createAuthenticationService(provider, identity);
  const session = createSessionService(provider, identity);

  const assessmentRepository = createAssessmentRepository(client);
  const assessmentProfile = createAssessmentProfileService();
  const assessmentValidation = createAssessmentValidationService();
  const assessment = createAssessmentService(
    assessmentRepository,
    assessmentValidation,
    assessmentProfile,
  );

  const exerciseRepository = createExerciseRepository(client);
  const workoutPlanRepository = createWorkoutPlanRepository(client);
  const workoutSessionRepository = createWorkoutSessionRepository(client);
  const workoutGenerator = createDeterministicWorkoutGenerator();
  const workout = createWorkoutService(
    assessment,
    exerciseRepository,
    workoutPlanRepository,
    workoutSessionRepository,
    workoutGenerator,
  );

  return { authentication, session, profile, identity, authorization, assessment, workout };
}

export type Services = ReturnType<typeof buildServices>;
