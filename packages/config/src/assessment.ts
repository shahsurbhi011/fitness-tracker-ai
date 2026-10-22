/**
 * Fitness Assessment option sets, limits, and derived-profile constants
 * (Packet 003 §7–§13). Single source of truth for the enums shared by
 * `@fitness/types`, `@fitness/validation`, web, and mobile.
 */

export const ASSESSMENT_SECTIONS = [
  'personal',
  'body',
  'goals',
  'activity',
  'experience',
  'medical',
  'equipment',
  'nutrition',
  'lifestyle',
  'review',
] as const;

export const BIOLOGICAL_SEXES = ['male', 'female', 'other'] as const;
export const MEASUREMENT_SYSTEMS = ['metric', 'imperial'] as const;

export const GOALS = [
  'lose_weight',
  'build_muscle',
  'improve_endurance',
  'increase_strength',
  'general_fitness',
  'maintain_health',
] as const;
export const MOTIVATION_LEVELS = ['low', 'medium', 'high'] as const;

export const ACTIVITY_LEVELS = [
  'sedentary',
  'lightly_active',
  'moderately_active',
  'very_active',
  'extremely_active',
] as const;
export const OCCUPATION_TYPES = ['desk', 'standing', 'physical', 'mixed'] as const;
export const STEPS_BANDS = ['under_5k', '5k_10k', '10k_15k', 'over_15k'] as const;

export const EXPERIENCE_LEVELS = ['beginner', 'novice', 'intermediate', 'advanced'] as const;
export const WORKOUT_DURATIONS = [15, 30, 45, 60, 90] as const;
export const ACTIVITIES = [
  'weightlifting',
  'running',
  'cycling',
  'yoga',
  'hiit',
  'swimming',
  'sports',
  'bodyweight',
] as const;

export const MEDICAL_CONDITIONS = [
  'hypertension',
  'heart_disease',
  'diabetes',
  'asthma',
  'joint_issues',
  'back_pain',
  'pregnancy',
  'other',
] as const;
export const INJURIES = ['knee', 'shoulder', 'back', 'ankle', 'wrist', 'hip', 'other'] as const;

export const TRAINING_LOCATIONS = ['home', 'gym', 'outdoor', 'mixed'] as const;
export const EQUIPMENT = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'kettlebell',
  'resistance_bands',
  'pull_up_bar',
  'bench',
  'cardio_machine',
  'full_gym',
] as const;

export const DIETARY_PATTERNS = [
  'omnivore',
  'vegetarian',
  'vegan',
  'pescatarian',
  'keto',
  'paleo',
  'halal',
  'kosher',
  'other',
] as const;
export const ALLERGIES = ['nuts', 'dairy', 'gluten', 'shellfish', 'eggs', 'soy', 'other'] as const;

export const STRESS_LEVELS = ['low', 'moderate', 'high'] as const;
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const WORKOUT_TIMES = ['morning', 'afternoon', 'evening'] as const;

/** TDEE activity multipliers (Packet 003 §13). */
export const ACTIVITY_MULTIPLIERS: Record<(typeof ACTIVITY_LEVELS)[number], number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extremely_active: 1.9,
};

/** Conditions that flag a need for medical clearance (Packet 003 §13, FA-PROF-004). */
export const CLEARANCE_CONDITIONS = ['hypertension', 'heart_disease', 'pregnancy'] as const;

/** Numeric/length limits (Packet 003 §7, §9). */
export const ASSESSMENT_LIMITS = {
  ageMin: 13,
  ageMax: 100,
  heightCmMin: 90,
  heightCmMax: 250,
  weightKgMin: 30,
  weightKgMax: 400,
  bodyFatMin: 3,
  bodyFatMax: 60,
  sleepHoursMin: 3,
  sleepHoursMax: 14,
  mealsMin: 1,
  mealsMax: 8,
  frequencyMin: 0,
  frequencyMax: 14,
  timeframeWeeksMin: 4,
  timeframeWeeksMax: 104,
  secondaryGoalsMax: 3,
  dislikedFoodsMax: 280,
} as const;

/** Fitness Profile schema version (cross-packet contract, Packet 003 §13). */
export const PROFILE_VERSION = '1.0' as const;
