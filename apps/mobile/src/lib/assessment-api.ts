import type { ApiResponse, Assessment, AssessmentAnswers, FitnessProfile } from '@fitness/types';
import { supabase } from './supabase';
import { getApiBaseUrl } from './env';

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
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: { ...headers, ...((init?.headers as Record<string, string> | undefined) ?? {}) },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) {
    throw new ApiClientError(json.error.code, json.error.message, res.status);
  }
  return json.data;
}

export interface SubmitResult {
  assessment: Assessment;
  profile: FitnessProfile;
  version: number;
}

/** Mobile client for /api/v1/assessments (online-first; bearer auth). */
export const assessmentApi = {
  startOrResume: () => call<{ assessment: Assessment }>('/api/v1/assessments', { method: 'POST' }),
  saveDraft: (id: string, answers: AssessmentAnswers) =>
    call<{ assessment: Assessment }>(`/api/v1/assessments/${id}/draft`, {
      method: 'PATCH',
      body: JSON.stringify({ answers }),
    }),
  submit: (id: string) =>
    call<SubmitResult>(`/api/v1/assessments/${id}/submit`, { method: 'POST' }),
};
