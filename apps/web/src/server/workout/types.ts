/**
 * Internal Workout Engine types (Packet 004 Phase 2). These are implementation
 * details of the deterministic generator and its rule engines — they are NOT
 * part of the shared cross-packet contract (`@fitness/types`). The persisted /
 * API-facing shapes remain the `@fitness/types` `WorkoutPlanVersion` family.
 */
import type {
  CardioPrescription,
  Exercise,
  FitnessProfile,
  MovementPattern,
  MuscleGroup,
  PlanDay,
  PlanSafetySummary,
  PlanWeek,
  RecommendedIntensity,
  SafetyContext,
  SlotRole,
  SplitType,
  WorkoutTemplate,
} from '@fitness/types';

/** EligibilityRuleEngine result (§23). Business ineligibility is data, not an exception. */
export interface EligibilityResult {
  eligible: boolean;
  reason: 'no_profile' | null;
  routeToClearance: boolean;
  appliedDefaults: string[];
}

/** SplitSelectionEngine result (§16.3). */
export interface SplitSelection {
  splitType: SplitType;
  template: WorkoutTemplate;
  /** Number of template days actually scheduled = min(freq, template days, MAX). */
  effectiveDays: number;
}

/** RecoveryEngine layout (§20/§21). */
export interface RecoveryLayout {
  /** Template day indices that will be trained (deterministic, ascending). */
  trainingDayIndices: number[];
  restDayCount: number;
  /** 0-based deload week index, or null when the mesocycle is < 4 weeks. */
  deloadWeekIndex: number | null;
  /** True when ≥48h/muscle spacing holds for the chosen layout. */
  spacingOk: boolean;
}

/** A template slot with its VolumeEngine-resolved set count. */
export interface ResolvedSlot {
  movementPattern: MovementPattern;
  targetMuscles: MuscleGroup[];
  role: SlotRole;
  setCount: number;
}

export interface ResolvedDay {
  dayIndex: number;
  label: string;
  slots: ResolvedSlot[];
}

/** VolumeEngine output. */
export interface VolumePlan {
  days: ResolvedDay[];
  /** Weekly sets per muscle group after distribution (for QualityEngine bands). */
  weeklyByMuscle: Partial<Record<MuscleGroup, number>>;
}

/** ExerciseSelectionEngine intermediate (before intensity is applied). */
export interface SelectedPick {
  exercise: Exercise;
  sets: number;
}

export interface SelectedDay {
  dayIndex: number;
  label: string;
  picks: SelectedPick[];
  cardio: CardioPrescription[];
}

export interface SelectionResult {
  days: SelectedDay[];
  dropped: DroppedSlotRecord[];
}

/** A slot that could not be filled or was removed (recorded, never fatal). */
export interface DroppedSlotRecord {
  dayIndex: number;
  movementPattern: MovementPattern;
  targetMuscles: MuscleGroup[];
  reason: 'no_match' | 'safety_excluded' | 'unresolvable';
}

/** WorkoutQualityEngine issue + report (§16.7). */
export interface QualityIssue {
  code:
    | 'empty_day'
    | 'volume_out_of_band'
    | 'safety_violation'
    | 'equipment_infeasible'
    | 'spacing_violation'
    | 'invalid_prescription';
  detail: string;
  weekIndex?: number;
  dayIndex?: number;
}

export interface QualityReport {
  ok: boolean;
  repaired: boolean;
  issues: QualityIssue[];
}

/**
 * Immutable generation context (approved architecture). Threaded step-to-step by
 * the DeterministicWorkoutGenerator via copy-on-write; frozen in development.
 * Engines never receive or mutate it — the generator writes each field from an
 * engine's pure return value. Write-once per field (except `baseDays`/`schedule`,
 * transformed in sequence, and `dropped`, an append-only log).
 */
export interface WorkoutGenerationContext {
  readonly profile: FitnessProfile;
  readonly catalog: readonly Exercise[];
  readonly template: WorkoutTemplate;
  readonly splitType: SplitType;
  readonly effectiveDays: number;
  readonly weeks: number;
  readonly safety?: SafetyContext;
  readonly layout?: RecoveryLayout;
  readonly volume?: VolumePlan;
  readonly baseDays?: PlanDay[];
  readonly safetySummary?: PlanSafetySummary;
  readonly schedule?: PlanWeek[];
  readonly quality?: QualityReport;
  readonly dropped: readonly DroppedSlotRecord[];
}

/** Re-export the caps type name for engine signatures. */
export type IntensityCap = RecommendedIntensity;
