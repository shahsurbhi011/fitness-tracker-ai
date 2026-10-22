import type {
  ApiResponse,
  Assessment,
  AssessmentAnswers,
  AssessmentVersionSummary,
  FitnessProfile,
  Profile,
  WorkoutPlan,
  WorkoutPlanVersion,
  WorkoutSession,
} from '@fitness/types';

/** Error thrown when the API returns a non-success envelope. */
export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) {
    throw new ApiClientError(json.error.code, json.error.message, res.status);
  }
  return json.data;
}

export interface SessionData {
  profile: Profile;
  emailVerified: boolean;
}

export interface RegisterResult {
  userId: string;
  email: string;
  emailVerified: boolean;
  verificationRequired: boolean;
}

/** Typed client for the /api/v1/auth endpoints (same-origin; httpOnly cookies). */
export const authApi = {
  session: () => call<SessionData>('/api/v1/auth/session'),
  login: (body: { email: string; password: string }) =>
    call<SessionData>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: { email: string; password: string; displayName?: string }) =>
    call<RegisterResult>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => call<Record<string, never>>('/api/v1/auth/logout', { method: 'POST' }),
  requestPasswordReset: (body: { email: string }) =>
    call<{ message: string }>('/api/v1/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateProfile: (body: {
    displayName?: string;
    avatarUrl?: string;
    onboardingCompleted?: boolean;
  }) =>
    call<{ profile: Profile }>('/api/v1/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};

export interface SubmitResult {
  assessment: Assessment;
  profile: FitnessProfile;
  version: number;
}

/** Typed client for the /api/v1/assessments endpoints used by the wizard. */
export const assessmentApi = {
  startOrResume: () => call<{ assessment: Assessment }>('/api/v1/assessments', { method: 'POST' }),
  saveDraft: (id: string, answers: AssessmentAnswers) =>
    call<{ assessment: Assessment }>(`/api/v1/assessments/${id}/draft`, {
      method: 'PATCH',
      body: JSON.stringify({ answers }),
    }),
  submit: (id: string) =>
    call<SubmitResult>(`/api/v1/assessments/${id}/submit`, { method: 'POST' }),
  history: (cursor?: number) =>
    call<{ versions: AssessmentVersionSummary[]; nextCursor: number | null }>(
      `/api/v1/assessments/history${cursor != null ? `?cursor=${cursor}` : ''}`,
    ),
};

export interface WorkoutPlanResult {
  plan: WorkoutPlan;
  version: WorkoutPlanVersion;
  /** Server-authoritative current week (Phase 3 decision #3). */
  currentWeekIndex: number;
}

export interface WorkoutHistoryPage {
  versions: WorkoutPlanVersion[];
  nextCursor: number | null;
}

export type SessionStatusChange = 'completed' | 'skipped';

/** Typed client for the Packet 004 Phase 2 /api/v1/workouts + /exercises endpoints. */
export const workoutApi = {
  latest: () => call<WorkoutPlanResult>('/api/v1/workouts/plan/latest'),
  planById: (id: string) => call<{ plan: WorkoutPlan }>(`/api/v1/workouts/plan/${id}`),
  generate: () => call<WorkoutPlanResult>('/api/v1/workouts/plan/generate', { method: 'POST' }),
  history: (cursor?: number) =>
    call<WorkoutHistoryPage>(
      `/api/v1/workouts/plan/history${cursor != null ? `?cursor=${cursor}` : ''}`,
    ),
  sessions: (week: number) =>
    call<{ sessions: WorkoutSession[] }>(`/api/v1/workouts/sessions?week=${week}`),
  completeSession: (id: string, status: SessionStatusChange) =>
    call<{ session: WorkoutSession }>(`/api/v1/workouts/sessions/${id}/complete?status=${status}`, {
      method: 'POST',
    }),
};
