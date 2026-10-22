import type {
  Assessment,
  AssessmentAnswers,
  AssessmentVersionSummary,
  Database,
  FitnessProfile,
  Json,
} from '@fitness/types';
import { ApiException, errors } from '../http/errors';
import type { RequestClient } from '../supabase/client';

type AssessmentRow = Database['public']['Tables']['fitness_assessments']['Row'];
type VersionRow = Database['public']['Tables']['fitness_assessment_versions']['Row'];

export interface VersionPage {
  versions: AssessmentVersionSummary[];
  nextCursor: number | null;
}

function toAssessment(row: AssessmentRow): Assessment {
  return {
    id: row.id,
    status: row.status as Assessment['status'],
    currentVersion: row.current_version,
    answers: (row.answers ?? {}) as unknown as AssessmentAnswers,
    profile: (row.profile ?? null) as unknown as FitnessProfile | null,
    submittedAt: row.submitted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toVersionSummary(row: VersionRow): AssessmentVersionSummary {
  return {
    version: row.version,
    createdAt: row.created_at,
    profile: row.profile as unknown as FitnessProfile,
  };
}

/** Maps a submit-RPC Postgres error to the standard API error. */
function mapSubmitError(code: string | undefined): ApiException {
  switch (code) {
    case '23505':
      return errors.conflict('Assessment has already been submitted.');
    case '42501':
      return errors.forbidden();
    case 'P0002':
      return errors.notFound('Assessment not found.');
    default:
      return errors.internal('Unable to submit assessment.');
  }
}

/**
 * Persistence for the fitness assessment aggregate + immutable versions
 * (Packet 003 §17). Uses the RLS-scoped client, so every query is constrained
 * to the authenticated owner. Contains no business logic.
 */
export interface AssessmentRepository {
  getOwn(): Promise<Assessment | null>;
  getById(id: string): Promise<Assessment | null>;
  createOrGetDraft(): Promise<Assessment>;
  updateAnswers(id: string, answers: AssessmentAnswers): Promise<Assessment | null>;
  submit(id: string, profile: FitnessProfile): Promise<Assessment>;
  listVersions(limit: number, cursor: number | null): Promise<VersionPage>;
}

export function createAssessmentRepository(client: RequestClient): AssessmentRepository {
  async function resolveOwnerId(): Promise<string> {
    const { data, error } = await client.from('profiles').select('id').single();
    if (error || !data) throw errors.internal('Unable to resolve profile.');
    return data.id;
  }

  return {
    async getOwn() {
      const { data, error } = await client.from('fitness_assessments').select('*').maybeSingle();
      if (error) throw errors.internal('Unable to load assessment.');
      return data ? toAssessment(data) : null;
    },

    async getById(id) {
      const { data, error } = await client
        .from('fitness_assessments')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw errors.internal('Unable to load assessment.');
      return data ? toAssessment(data) : null;
    },

    async createOrGetDraft() {
      const { data: existing, error: readError } = await client
        .from('fitness_assessments')
        .select('*')
        .maybeSingle();
      if (readError) throw errors.internal('Unable to load assessment.');

      if (existing) {
        if (existing.status === 'submitted') {
          // Reopen for editing (answers retained) — Packet 003 §12.
          const { data: reopened, error: reopenError } = await client
            .from('fitness_assessments')
            .update({ status: 'draft' })
            .eq('id', existing.id)
            .select('*')
            .single();
          if (reopenError || !reopened) throw errors.internal('Unable to reopen assessment.');
          return toAssessment(reopened);
        }
        return toAssessment(existing);
      }

      const ownerId = await resolveOwnerId();
      const { data: created, error: createError } = await client
        .from('fitness_assessments')
        .insert({ owner_id: ownerId })
        .select('*')
        .single();
      if (createError || !created) throw errors.internal('Unable to create assessment.');
      return toAssessment(created);
    },

    async updateAnswers(id, answers) {
      const { data, error } = await client
        .from('fitness_assessments')
        .update({ answers: answers as unknown as Json })
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (error) throw errors.internal('Unable to save draft.');
      return data ? toAssessment(data) : null;
    },

    async submit(id, profile) {
      const { data, error } = await client.rpc('fn_submit_fitness_assessment_v1', {
        p_assessment_id: id,
        p_profile: profile as unknown as Json,
      });
      if (error) throw mapSubmitError(error.code);
      if (!data) throw errors.internal('Unable to submit assessment.');
      return toAssessment(data as unknown as AssessmentRow);
    },

    async listVersions(limit, cursor) {
      let query = client
        .from('fitness_assessment_versions')
        .select('*')
        .order('version', { ascending: false })
        .limit(limit + 1);
      if (cursor !== null) query = query.lt('version', cursor);

      const { data, error } = await query;
      if (error) throw errors.internal('Unable to load assessment history.');

      const rows = data ?? [];
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore ? (page[page.length - 1]?.version ?? null) : null;
      return { versions: page.map(toVersionSummary), nextCursor };
    },
  };
}
