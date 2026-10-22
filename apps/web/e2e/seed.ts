import { type APIRequestContext, expect } from '@playwright/test';

/** Dedicated E2E user (password satisfies the ≥12-char policy). */
export const E2E_USER = {
  email: 'e2e@fitness.local',
  password: 'E2ePassw0rd!23',
  displayName: 'E2E',
};

const ANSWERS = {
  personal: { dateOfBirth: '1994-01-01', biologicalSex: 'male' },
  body: { measurementSystem: 'metric', heightCm: 180, weightKg: 80 },
  goals: { primaryGoal: 'build_muscle' },
  activity: { dailyActivityLevel: 'moderately_active' },
  experience: { experienceLevel: 'intermediate', trainingFrequencyPerWeek: 4 },
  medical: { hasMedicalConditions: false, safetyAcknowledged: true },
  equipment: { trainingLocation: 'gym', availableEquipment: ['full_gym'] },
  nutrition: { dietaryPattern: 'omnivore' },
  lifestyle: {},
  review: { termsAccepted: true },
};

/**
 * Ensure the E2E user exists and has a submitted assessment + an active workout
 * plan. Idempotent: register is ignored if the user exists; the assessment is
 * (re)opened, filled, submitted; a plan is generated. Cookies persist within the
 * given request context (login → subsequent authenticated calls).
 */
export async function seedWorkoutUser(request: APIRequestContext): Promise<void> {
  await request.post('/api/v1/auth/register', { data: E2E_USER }).catch(() => undefined);

  const login = await request.post('/api/v1/auth/login', {
    data: { email: E2E_USER.email, password: E2E_USER.password },
  });
  expect(login.ok(), 'E2E login should succeed').toBeTruthy();

  const draft = await request.post('/api/v1/assessments');
  const draftBody = await draft.json();
  const assessmentId = draftBody.data.assessment.id as string;

  await request.patch(`/api/v1/assessments/${assessmentId}/draft`, { data: { answers: ANSWERS } });
  await request.post(`/api/v1/assessments/${assessmentId}/submit`).catch(() => undefined);
  await request.post('/api/v1/workouts/plan/generate');
}
