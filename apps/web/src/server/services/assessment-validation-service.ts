import type { AssessmentAnswers } from '@fitness/types';
import { assessmentSubmitSchema, type AssessmentSubmitInput } from '@fitness/validation';
import { ApiException } from '../http/errors';

/**
 * Business-rule validation for the assessment (Packet 003 §16). Applies the
 * shared strict submit schema (which encodes the cross-field rules) to the
 * *stored* answers at submission time — no duplication of schema logic (ADR-007).
 */
export interface AssessmentValidationService {
  validateForSubmission(answers: AssessmentAnswers): AssessmentSubmitInput;
}

export function createAssessmentValidationService(): AssessmentValidationService {
  return {
    validateForSubmission(answers) {
      const result = assessmentSubmitSchema.safeParse(answers);
      if (!result.success) {
        const first = result.error.issues[0];
        const detail = first
          ? `${first.path.join('.')}: ${first.message}`
          : 'Assessment is incomplete.';
        // Semantically invalid (incomplete) submission → 422 (Packet 003 §15).
        throw new ApiException('VALIDATION_ERROR', 422, detail);
      }
      return result.data;
    },
  };
}
