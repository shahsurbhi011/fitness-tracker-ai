import type { Assessment, AssessmentAnswers, FitnessProfile } from '@fitness/types';
import type { AssessmentDraftInput } from '@fitness/validation';
import { errors } from '../http/errors';
import type { AssessmentRepository, VersionPage } from '../repositories/assessment-repository';
import type { AssessmentProfileService } from './assessment-profile-service';
import type { AssessmentValidationService } from './assessment-validation-service';

export interface SubmitResult {
  assessment: Assessment;
  profile: FitnessProfile;
  version: number;
}

export interface LatestResult {
  assessment: Assessment;
  profile: FitnessProfile;
}

/** Shallow-merge patch sections onto the existing answers (Packet 003 §12). */
function mergeAnswers(base: AssessmentAnswers, patch: AssessmentDraftInput): AssessmentAnswers {
  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [section, values] of Object.entries(patch)) {
    if (values === undefined) continue;
    const existing = (merged[section] ?? {}) as Record<string, unknown>;
    merged[section] = { ...existing, ...(values as Record<string, unknown>) };
  }
  return merged as AssessmentAnswers;
}

/**
 * Orchestrates the assessment lifecycle (Packet 003 §16): create/resume draft,
 * merge draft, submit (validate → derive profile → atomic version), latest,
 * history. Ownership is enforced by RLS + the submit RPC.
 */
export interface AssessmentService {
  startOrResume(): Promise<Assessment>;
  getById(id: string): Promise<Assessment>;
  saveDraft(id: string, patch: AssessmentDraftInput): Promise<Assessment>;
  submit(id: string): Promise<SubmitResult>;
  getLatest(): Promise<LatestResult>;
  getHistory(limit: number, cursor: number | null): Promise<VersionPage>;
}

export function createAssessmentService(
  repository: AssessmentRepository,
  validation: AssessmentValidationService,
  profileService: AssessmentProfileService,
): AssessmentService {
  return {
    async startOrResume() {
      return repository.createOrGetDraft();
    },

    async getById(id) {
      const assessment = await repository.getById(id);
      if (!assessment) throw errors.notFound('Assessment not found.');
      return assessment;
    },

    async saveDraft(id, patch) {
      const existing = await repository.getById(id);
      if (!existing) throw errors.notFound('Assessment not found.');
      if (existing.status !== 'draft') {
        throw errors.conflict('Assessment is not editable; reopen it first.');
      }
      const merged = mergeAnswers(existing.answers, patch);
      const updated = await repository.updateAnswers(id, merged);
      if (!updated) throw errors.notFound('Assessment not found.');
      return updated;
    },

    async submit(id) {
      const existing = await repository.getById(id);
      if (!existing) throw errors.notFound('Assessment not found.');
      if (existing.status !== 'draft') {
        throw errors.conflict('Assessment has already been submitted.');
      }
      const validated = validation.validateForSubmission(existing.answers);
      const profile = profileService.derive(validated);
      const assessment = await repository.submit(id, profile);
      return { assessment, profile, version: assessment.currentVersion };
    },

    async getLatest() {
      const assessment = await repository.getOwn();
      if (!assessment || !assessment.profile) {
        throw errors.notFound('No submitted assessment found.');
      }
      return { assessment, profile: assessment.profile };
    },

    async getHistory(limit, cursor) {
      return repository.listVersions(limit, cursor);
    },
  };
}
