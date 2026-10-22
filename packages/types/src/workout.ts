/**
 * Workout Engine domain types (Packet 004 §14). The canonical cross-packet
 * contract consumed by the (Phase 2) rule engines/services, web, mobile, and
 * future packets (005 Nutrition, 007 AI Coach, 008 Analytics).
 *
 * Enum unions are derived from the single source of truth in `@fitness/config`.
 * `Goal`, `Equipment`, and `RecommendedIntensity` are reused from Packet 003
 * (no parallel types are introduced — Packet 004 §28).
 */
import type {
  CARDIO_INTENSITIES,
  EXERCISE_DIFFICULTIES,
  EXERCISE_MECHANICS,
  MOVEMENT_PATTERNS,
  MUSCLE_GROUPS,
  PLAN_STATUS,
  SESSION_STATUS,
  SLOT_ROLES,
  SPLIT_TYPES,
} from '@fitness/config';
import type { Equipment, FitnessProfile, Goal, RecommendedIntensity } from './assessment';

export type MovementPattern = (typeof MOVEMENT_PATTERNS)[number];
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];
export type ExerciseMechanic = (typeof EXERCISE_MECHANICS)[number];
export type ExerciseDifficulty = (typeof EXERCISE_DIFFICULTIES)[number];
export type SplitType = (typeof SPLIT_TYPES)[number];
export type SlotRole = (typeof SLOT_ROLES)[number];
export type SessionStatus = (typeof SESSION_STATUS)[number];
export type PlanStatus = (typeof PLAN_STATUS)[number];
export type CardioIntensity = (typeof CARDIO_INTENSITIES)[number];

/** Exercise Library entry (reference data — Packet 004 §14, §15). */
export interface Exercise {
  id: string;
  slug: string;
  name: string;
  movementPattern: MovementPattern;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  mechanics: ExerciseMechanic;
  equipment: Equipment[]; // empty ⇒ bodyweight
  difficulty: ExerciseDifficulty;
  isUnilateral: boolean;
  contraindicationTags: string[]; // aligns with FitnessProfile.contraindications ('condition:*'/'injury:*')
  instructions: string | null; // text only (no media in MVP — PD-EL-05)
}

/** Reusable template blueprint (no user data — Packet 004 §14). */
export interface WorkoutTemplate {
  id: string;
  slug: string;
  name: string;
  splitType: SplitType;
  daysPerWeek: number;
  days: WorkoutTemplateDay[];
}

export interface WorkoutTemplateDay {
  dayIndex: number;
  label: string;
  slots: WorkoutSlot[];
}

export interface WorkoutSlot {
  movementPattern: MovementPattern;
  targetMuscles: MuscleGroup[];
  role: SlotRole;
  setCount: number; // base value; resolved by VolumeEngine (Phase 2)
}

/** User-assigned generated program aggregate (one active/user — Packet 004 §14). */
export interface WorkoutPlan {
  id: string;
  status: PlanStatus;
  currentVersion: number;
  goal: Goal;
  splitType: SplitType;
  weeks: number;
  profileVersionRef: string; // FitnessProfile.profileVersion used
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Immutable snapshot of a fully-resolved plan (Packet 004 §14, §18). */
export interface WorkoutPlanVersion {
  version: number;
  createdAt: string;
  generatorId: string; // e.g. "deterministic@1"
  goal: Goal;
  splitType: SplitType;
  weeks: number;
  schedule: PlanWeek[];
  safety: PlanSafetySummary;
}

export interface PlanWeek {
  weekIndex: number;
  isDeload: boolean;
  days: PlanDay[];
}

export interface PlanDay {
  dayIndex: number;
  label: string;
  exercises: ExercisePrescription[];
  cardio: CardioPrescription[];
  warmup: string[];
  cooldown: string[];
}

export interface ExercisePrescription {
  exerciseId: string;
  exerciseSlug: string;
  name: string; // snapshot for immutability
  sets: number;
  repRange: [number, number];
  restSeconds: number;
  targetRIR: number;
  notes?: string;
}

export interface CardioPrescription {
  modality: 'user_choice';
  minutes: number;
  intensity: CardioIntensity;
}

export interface PlanSafetySummary {
  requiresMedicalClearance: boolean;
  appliedIntensityLevel: RecommendedIntensity; // reuse Packet 003 type
  excludedContraindications: string[];
  disclaimerId: string;
}

/**
 * Safety Context — pure product of the pre-pass (Packet 004 §12 step 2);
 * consumed by Selection/Intensity, re-applied by the late enforcement pass.
 * Not persisted (advisory intermediate).
 */
export interface SafetyContext {
  excludedTags: string[]; // matches Exercise.contraindicationTags / FitnessProfile.contraindications
  excludedPatterns: MovementPattern[];
  intensityCap: RecommendedIntensity; // reuse Packet 003 type
  requiresClearance: boolean;
}

/** A single workout instance for one (week, day) of a version (Packet 004 §14). */
export interface WorkoutSession {
  id: string;
  planId: string;
  planVersion: number;
  weekIndex: number;
  dayIndex: number;
  status: SessionStatus;
  completedAt: string | null;
}

// --- Generator seam (PD-AI-01) — swap point for Packet 007 ------------------

export interface WorkoutGenerationInput {
  profile: FitnessProfile;
  catalog: Exercise[];
  template: WorkoutTemplate;
}

export interface WorkoutGenerator {
  generate(input: WorkoutGenerationInput): WorkoutPlanVersion;
}
