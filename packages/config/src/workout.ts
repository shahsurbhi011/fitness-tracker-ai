/**
 * Workout Engine option sets and approved v1 methodology default tables
 * (Packet 004 §15, §16.8). Single source of truth for the enums + numeric
 * default tables shared by `@fitness/types`, `@fitness/validation`, the (Phase 2)
 * rule engines, web, and mobile.
 *
 * These are the APPROVED v1 defaults (Packet 004 §16.8). Cells that are
 * safety/medical/legal-adjacent remain ⚠ pending sign-off (cardio frequency,
 * intensity cap values, deload cadence); their VALUES gate production, not the
 * structural build. No product behavior is invented here — this is reference
 * configuration only. The split-by-frequency×experience selection table and the
 * cardio/deload parameters are consumed by the Phase 2 rule engines and are
 * intentionally not encoded here.
 */
import { EXPERIENCE_LEVELS, GOALS } from './assessment';

type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
type Goal = (typeof GOALS)[number];
type RecommendedIntensity = 'low' | 'moderate' | 'high';

// --- Taxonomy (PD-EL-03) ----------------------------------------------------

/** Movement patterns (Packet 004 §15, PD-EL-03). */
export const MOVEMENT_PATTERNS = [
  'squat',
  'hinge',
  'lunge',
  'horizontal_push',
  'vertical_push',
  'horizontal_pull',
  'vertical_pull',
  'carry',
  'core',
  'cardio',
] as const;

/** Muscle groups (Packet 004 §15, PD-EL-03). */
export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'full_body',
] as const;

// --- Exercise + plan enums --------------------------------------------------

/** Exercise mechanics (Packet 004 §14). */
export const EXERCISE_MECHANICS = ['compound', 'isolation'] as const;

/** Exercise difficulty ceiling (Packet 004 §14). */
export const EXERCISE_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;

/** Canonical training splits (Packet 004 §16.8). Hybrid frequency arrangements
 * (e.g. "PPL + UL") are realized by the Phase 2 SplitSelectionEngine choosing a
 * template of the appropriate frequency; the canonical split type is one of these. */
export const SPLIT_TYPES = ['full_body', 'upper_lower', 'push_pull_legs'] as const;

/** Template slot roles (Packet 004 §14). */
export const SLOT_ROLES = ['primary', 'accessory'] as const;

/** Workout session lifecycle (Packet 004 §14, §17.2). */
export const SESSION_STATUS = ['scheduled', 'completed', 'skipped'] as const;

/** Workout plan lifecycle (Packet 004 §14, §17.2). */
export const PLAN_STATUS = ['active', 'archived'] as const;

/** Cardio prescription intensity (Packet 004 §14). */
export const CARDIO_INTENSITIES = ['easy', 'moderate'] as const;

// --- Deterministic generation constants -------------------------------------

/** Deterministic workout-engine generator identifier (Packet 004 §14, §18). */
export const WORKOUT_GENERATOR_ID = 'deterministic@1' as const;

/** Default mesocycle length in weeks (PD-PER-02, Packet 004 §16.8). */
export const MESOCYCLE_WEEKS = 4 as const;

/** Maximum effective training days per week (PD-SCH-01, Packet 004 §16.8/§20). */
export const MAX_TRAINING_DAYS = 6 as const;

// --- Approved v1 methodology default tables (Packet 004 §16.8) --------------

/** Weekly sets per muscle group by experience (PD-VOL-01). `max` is the cap. */
export const VOLUME_BY_EXPERIENCE: Record<ExperienceLevel, { min: number; max: number }> = {
  beginner: { min: 8, max: 10 },
  novice: { min: 10, max: 12 },
  intermediate: { min: 12, max: 16 },
  advanced: { min: 16, max: 20 },
};

/** Cardio inclusion for a goal (PD-WM-05). `⚠` frequency ranges pending sign-off. */
export type GoalCardio = 'optional' | { timesPerWeekMin: number; timesPerWeekMax: number };

/** Set/rep/rest/RIR + cardio by goal (PD-WM-02, PD-WM-05). Ranges are `[min, max]`. */
export interface GoalPrescription {
  sets: readonly [number, number];
  reps: readonly [number, number];
  restSeconds: readonly [number, number];
  targetRIR: readonly [number, number];
  cardio: GoalCardio;
}

export const GOAL_PRESCRIPTIONS: Record<Goal, GoalPrescription> = {
  increase_strength: {
    sets: [3, 5],
    reps: [3, 6],
    restSeconds: [120, 240],
    targetRIR: [1, 2],
    cardio: 'optional',
  },
  build_muscle: {
    sets: [3, 4],
    reps: [8, 12],
    restSeconds: [60, 120],
    targetRIR: [1, 3],
    cardio: 'optional',
  },
  improve_endurance: {
    sets: [2, 3],
    reps: [15, 20],
    restSeconds: [30, 60],
    targetRIR: [2, 3],
    cardio: { timesPerWeekMin: 2, timesPerWeekMax: 3 }, // ⚠ pending sign-off
  },
  lose_weight: {
    sets: [3, 3],
    reps: [10, 15],
    restSeconds: [45, 75],
    targetRIR: [2, 3],
    cardio: { timesPerWeekMin: 2, timesPerWeekMax: 2 }, // ⚠ pending sign-off
  },
  general_fitness: {
    sets: [3, 3],
    reps: [8, 15],
    restSeconds: [60, 90],
    targetRIR: [2, 3],
    cardio: 'optional',
  },
  maintain_health: {
    sets: [2, 3],
    reps: [8, 15],
    restSeconds: [60, 90],
    targetRIR: [3, 3],
    cardio: 'optional',
  },
};

/**
 * Intensity caps by `recommendedIntensity` (PD-INT-02). ⚠ exact values pending
 * safety sign-off. `low` is auto-applied when medical clearance is required.
 */
export const INTENSITY_CAPS: Record<
  RecommendedIntensity,
  { minRIR: number; allowFailure: boolean }
> = {
  low: { minRIR: 3, allowFailure: false },
  moderate: { minRIR: 2, allowFailure: false },
  high: { minRIR: 1, allowFailure: true },
};

// --- Split selection table (Packet 004 §16.8, PD-WM-01) ---------------------

type SplitType = (typeof SPLIT_TYPES)[number];

/** Frequency bands used to index the split-selection table. */
export type FrequencyBand = '1-2' | '3' | '4' | '5' | '6plus';

/** Map a weekly training frequency to its band (7+ capped to 6plus). */
export function frequencyBand(frequencyPerWeek: number): FrequencyBand {
  if (frequencyPerWeek <= 2) return '1-2';
  if (frequencyPerWeek === 3) return '3';
  if (frequencyPerWeek === 4) return '4';
  if (frequencyPerWeek === 5) return '5';
  return '6plus';
}

/**
 * Canonical split by (experience × frequency band) — faithful reduction of the
 * §16.8 table to the three canonical `SPLIT_TYPES`. Hybrid arrangements collapse
 * to their base split: "Upper/Lower (+FB)" → `upper_lower`; "PPL", "PPL + UL",
 * "PPL ×2" → `push_pull_legs`. The concrete template (and how many days are
 * scheduled) is resolved by the SplitSelectionEngine via nearest-template
 * fallback against the seeded catalog.
 */
export const SPLIT_SELECTION: Record<ExperienceLevel, Record<FrequencyBand, SplitType>> = {
  beginner: {
    '1-2': 'full_body',
    '3': 'full_body',
    '4': 'upper_lower',
    '5': 'upper_lower',
    '6plus': 'push_pull_legs',
  },
  novice: {
    '1-2': 'full_body',
    '3': 'full_body',
    '4': 'upper_lower',
    '5': 'upper_lower',
    '6plus': 'push_pull_legs',
  },
  intermediate: {
    '1-2': 'full_body',
    '3': 'full_body',
    '4': 'upper_lower',
    '5': 'push_pull_legs',
    '6plus': 'push_pull_legs',
  },
  advanced: {
    '1-2': 'full_body',
    '3': 'upper_lower',
    '4': 'upper_lower',
    '5': 'push_pull_legs',
    '6plus': 'push_pull_legs',
  },
};

// --- Progression (Packet 004 §19, PD-PR-01/03) ------------------------------

/** Week-based double-progression step: RIR reduction applied at week index w. */
export const PROGRESSION_RIR_STEP_PER_WEEK = 1 as const;

// --- Deload (Packet 004 §21, PD-DL-01) — ⚠ cadence/percentage pending -------

export const DELOAD = {
  /** 0-based week that is a deload for a 4-week mesocycle (week 4). */
  weekIndex: MESOCYCLE_WEEKS - 1,
  /** Volume multiplier applied on the deload week (~40–50% reduction). ⚠ */
  volumeMultiplier: 0.5,
  /** Additional RIR added on the deload week. ⚠ */
  extraRIR: 1,
} as const;

// --- Cardio blocks (Packet 004 §16.4/§16.8, PD-WM-05) — ⚠ params pending ----

export const CARDIO_DEFAULTS: { minutes: number; intensity: (typeof CARDIO_INTENSITIES)[number] } =
  {
    minutes: 20, // ⚠ pending sign-off
    intensity: 'moderate', // ⚠ pending sign-off
  };

// --- Warm-up / cooldown (Packet 004 §16.1, PD-WM-04) — ⚠ content generic ----

export const WARMUP_DEFAULTS: { warmup: readonly string[]; cooldown: readonly string[] } = {
  warmup: [
    '5 minutes light cardio (raise heart rate)',
    'Dynamic mobility for the day’s primary joints',
    '1–2 light ramp-up sets on the first exercise',
  ],
  cooldown: ['5 minutes easy walking', 'Light static stretching for the muscles trained'],
};

// --- Safety disclaimer (Packet 004 §22.4, PD-MS-04) — ⚠ legal copy pending ---

/** Stable disclaimer reference id; copy is Requires Product Decision (legal). */
export const WORKOUT_DISCLAIMER_ID = 'workout-safety-disclaimer-v1' as const;
