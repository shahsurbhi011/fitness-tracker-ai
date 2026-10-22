/**
 * Workout plan repository (Packet 004 §26). Owns the plan aggregate + immutable
 * versions + template reads. Thin: snake↔camel mapping, RLS-scoped, no business
 * logic. Version writes flow exclusively through fn_generate_workout_plan_v1.
 */
import type {
  Database,
  Json,
  WorkoutPlan,
  WorkoutPlanVersion,
  WorkoutTemplate,
  WorkoutTemplateDay,
} from '@fitness/types';
import { ApiException, errors } from '../http/errors';
import type { RequestClient } from '../supabase/client';

type PlanRow = Database['public']['Tables']['workout_plans']['Row'];
type VersionRow = Database['public']['Tables']['workout_plan_versions']['Row'];
type TemplateRow = Database['public']['Tables']['workout_templates']['Row'];

/** Aggregate fields persisted alongside the version snapshot. */
export interface WorkoutPlanInput {
  goal: string;
  splitType: string;
  weeks: number;
  profileVersionRef: string;
}

export interface VersionPage {
  versions: WorkoutPlanVersion[];
  nextCursor: number | null;
}

function toPlan(row: PlanRow): WorkoutPlan {
  return {
    id: row.id,
    status: row.status as WorkoutPlan['status'],
    currentVersion: row.current_version,
    goal: (row.goal ?? '') as WorkoutPlan['goal'],
    splitType: (row.split_type ?? 'full_body') as WorkoutPlan['splitType'],
    weeks: row.weeks ?? 0,
    profileVersionRef: row.profile_version_ref ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function toTemplate(row: TemplateRow): WorkoutTemplate {
  const definition = row.definition as unknown as { days: WorkoutTemplateDay[] };
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    splitType: row.split_type as WorkoutTemplate['splitType'],
    daysPerWeek: row.days_per_week,
    days: definition.days ?? [],
  };
}

/** Overlay the authoritative version number + timestamp onto a stored snapshot. */
function versionFromSnapshot(
  snapshot: unknown,
  version: number,
  createdAt: string,
): WorkoutPlanVersion {
  return { ...(snapshot as WorkoutPlanVersion), version, createdAt };
}

function mapGenerateError(code: string | undefined): ApiException {
  switch (code) {
    case '42501':
      return errors.forbidden();
    case 'P0002':
      return errors.notFound('Workout plan not found.');
    case '23505':
      return errors.conflict('Workout plan conflict.');
    default:
      return errors.internal('Unable to generate workout plan.');
  }
}

export interface WorkoutPlanRepository {
  listTemplates(): Promise<WorkoutTemplate[]>;
  getOwnPlan(): Promise<WorkoutPlan | null>;
  getById(id: string): Promise<WorkoutPlan | null>;
  getLatestVersion(): Promise<WorkoutPlanVersion | null>;
  listVersions(limit: number, cursor: number | null): Promise<VersionPage>;
  generate(
    plan: WorkoutPlanInput,
    snapshot: WorkoutPlanVersion,
    generatorId: string,
    sessions: Array<{ weekIndex: number; dayIndex: number }>,
  ): Promise<WorkoutPlan>;
}

export function createWorkoutPlanRepository(client: RequestClient): WorkoutPlanRepository {
  async function loadOwnPlanRow(): Promise<PlanRow | null> {
    const { data, error } = await client.from('workout_plans').select('*').maybeSingle();
    if (error) throw errors.internal('Unable to load workout plan.');
    return data ?? null;
  }

  return {
    async listTemplates() {
      const { data, error } = await client
        .from('workout_templates')
        .select('*')
        .order('slug', { ascending: true });
      if (error) throw errors.internal('Unable to load workout templates.');
      return (data ?? []).map(toTemplate);
    },

    async getOwnPlan() {
      const row = await loadOwnPlanRow();
      return row ? toPlan(row) : null;
    },

    async getById(id) {
      const { data, error } = await client
        .from('workout_plans')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw errors.internal('Unable to load workout plan.');
      return data ? toPlan(data) : null;
    },

    async getLatestVersion() {
      const row = await loadOwnPlanRow();
      if (!row || !row.latest_version || row.current_version < 1) return null;
      return versionFromSnapshot(row.latest_version, row.current_version, row.updated_at);
    },

    async listVersions(limit, cursor) {
      let query = client
        .from('workout_plan_versions')
        .select('*')
        .order('version', { ascending: false })
        .limit(limit + 1);
      if (cursor !== null) query = query.lt('version', cursor);

      const { data, error } = await query;
      if (error) throw errors.internal('Unable to load workout history.');

      const rows = (data ?? []) as VersionRow[];
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore ? (page[page.length - 1]?.version ?? null) : null;
      return {
        versions: page.map((row) => versionFromSnapshot(row.snapshot, row.version, row.created_at)),
        nextCursor,
      };
    },

    async generate(plan, snapshot, generatorId, sessions) {
      const { data, error } = await client.rpc('fn_generate_workout_plan_v1', {
        p_plan: plan as unknown as Json,
        p_snapshot: snapshot as unknown as Json,
        p_generator_id: generatorId,
        p_sessions: sessions as unknown as Json,
      });
      if (error) throw mapGenerateError(error.code);
      if (!data) throw errors.internal('Unable to generate workout plan.');
      return toPlan(data as unknown as PlanRow);
    },
  };
}
