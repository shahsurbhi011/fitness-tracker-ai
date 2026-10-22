/**
 * Exercise Library repository (Packet 004 §26). Reads the reference catalog
 * (authenticated read-only). Thin: maps snake_case → camelCase; no business
 * logic. Uses the RLS-scoped request client.
 */
import type { Database, Exercise } from '@fitness/types';
import type { ExerciseListQuery } from '@fitness/validation';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@fitness/config';
import { errors } from '../http/errors';
import type { RequestClient } from '../supabase/client';

type ExerciseRow = Database['public']['Tables']['exercises']['Row'];

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    movementPattern: row.movement_pattern as Exercise['movementPattern'],
    primaryMuscles: row.primary_muscles as Exercise['primaryMuscles'],
    secondaryMuscles: row.secondary_muscles as Exercise['secondaryMuscles'],
    mechanics: row.mechanics as Exercise['mechanics'],
    equipment: row.equipment as Exercise['equipment'],
    difficulty: row.difficulty as Exercise['difficulty'],
    isUnilateral: row.is_unilateral,
    contraindicationTags: row.contraindication_tags,
    instructions: row.instructions,
  };
}

export interface ExercisePage {
  exercises: Exercise[];
  nextCursor: string | null;
}

export interface ExerciseRepository {
  /** Full catalog snapshot for deterministic generation (ordered by slug). */
  getAll(): Promise<Exercise[]>;
  /** Paginated, filterable catalog browse (WK-API-007). */
  list(filter: ExerciseListQuery): Promise<ExercisePage>;
}

export function createExerciseRepository(client: RequestClient): ExerciseRepository {
  return {
    async getAll() {
      const { data, error } = await client
        .from('exercises')
        .select('*')
        .order('slug', { ascending: true });
      if (error) throw errors.internal('Unable to load exercises.');
      return (data ?? []).map(toExercise);
    },

    async list(filter) {
      const limit = Math.min(filter.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
      let query = client
        .from('exercises')
        .select('*')
        .order('slug', { ascending: true })
        .limit(limit + 1);
      if (filter.pattern) query = query.eq('movement_pattern', filter.pattern);
      if (filter.muscle) query = query.contains('primary_muscles', [filter.muscle]);
      if (filter.equipment) query = query.contains('equipment', [filter.equipment]);
      if (filter.cursor) query = query.gt('slug', filter.cursor);

      const { data, error } = await query;
      if (error) throw errors.internal('Unable to load exercises.');

      const rows = data ?? [];
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore ? (page[page.length - 1]?.slug ?? null) : null;
      return { exercises: page.map(toExercise), nextCursor };
    },
  };
}
