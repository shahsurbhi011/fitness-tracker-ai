/**
 * Fitness Assessment domain types (Packet 003 §8, §13, §14).
 *
 * Enum unions are derived from the single source of truth in `@fitness/config`
 * so web, mobile, validation, and the API all agree.
 */
import type {
  ACTIVITIES,
  ACTIVITY_LEVELS,
  ALLERGIES,
  BIOLOGICAL_SEXES,
  DIETARY_PATTERNS,
  EQUIPMENT,
  EXPERIENCE_LEVELS,
  GOALS,
  INJURIES,
  MEASUREMENT_SYSTEMS,
  MEDICAL_CONDITIONS,
  MOTIVATION_LEVELS,
  OCCUPATION_TYPES,
  STEPS_BANDS,
  STRESS_LEVELS,
  TRAINING_LOCATIONS,
  WEEKDAYS,
  WORKOUT_DURATIONS,
  WORKOUT_TIMES,
} from '@fitness/config';

export type BiologicalSex = (typeof BIOLOGICAL_SEXES)[number];
export type MeasurementSystem = (typeof MEASUREMENT_SYSTEMS)[number];
export type Goal = (typeof GOALS)[number];
export type MotivationLevel = (typeof MOTIVATION_LEVELS)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export type OccupationType = (typeof OCCUPATION_TYPES)[number];
export type StepsBand = (typeof STEPS_BANDS)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type WorkoutDuration = (typeof WORKOUT_DURATIONS)[number];
export type Activity = (typeof ACTIVITIES)[number];
export type MedicalCondition = (typeof MEDICAL_CONDITIONS)[number];
export type Injury = (typeof INJURIES)[number];
export type TrainingLocation = (typeof TRAINING_LOCATIONS)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type DietaryPattern = (typeof DIETARY_PATTERNS)[number];
export type Allergy = (typeof ALLERGIES)[number];
export type StressLevel = (typeof STRESS_LEVELS)[number];
export type Weekday = (typeof WEEKDAYS)[number];
export type WorkoutTime = (typeof WORKOUT_TIMES)[number];

export type AssessmentStatus = 'draft' | 'submitted';

/** Canonical (post-conversion to metric) assessment answers. All optional for drafts. */
export interface AssessmentAnswers {
  personal?: {
    dateOfBirth?: string;
    biologicalSex?: BiologicalSex;
    timezone?: string;
  };
  body?: {
    measurementSystem?: MeasurementSystem;
    heightCm?: number;
    weightKg?: number;
    targetWeightKg?: number;
    bodyFatPercentage?: number;
  };
  goals?: {
    primaryGoal?: Goal;
    secondaryGoals?: Goal[];
    targetTimeframeWeeks?: number;
    motivationLevel?: MotivationLevel;
  };
  activity?: {
    dailyActivityLevel?: ActivityLevel;
    occupationType?: OccupationType;
    stepsPerDayBand?: StepsBand;
  };
  experience?: {
    experienceLevel?: ExperienceLevel;
    trainingFrequencyPerWeek?: number;
    preferredWorkoutDurationMin?: WorkoutDuration;
    familiarActivities?: Activity[];
  };
  medical?: {
    hasMedicalConditions?: boolean;
    medicalConditions?: MedicalCondition[];
    injuries?: Injury[];
    takesMedication?: boolean;
    safetyAcknowledged?: boolean;
  };
  equipment?: {
    trainingLocation?: TrainingLocation;
    availableEquipment?: Equipment[];
  };
  nutrition?: {
    dietaryPattern?: DietaryPattern;
    allergies?: Allergy[];
    mealsPerDay?: number;
    dislikedFoods?: string;
  };
  lifestyle?: {
    sleepHoursPerNight?: number;
    stressLevel?: StressLevel;
    preferredWorkoutDays?: Weekday[];
    preferredWorkoutTime?: WorkoutTime;
  };
  review?: {
    termsAccepted?: boolean;
  };
}

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';
export type RecommendedIntensity = 'low' | 'moderate' | 'high';

/**
 * Deterministically derived Fitness Profile — the cross-packet contract
 * consumed by Workout, Nutrition, and AI Coach (Packet 003 §13, §25).
 */
export interface FitnessProfile {
  profileVersion: '1.0';
  age: number;
  biologicalSex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmiCategory: BmiCategory;
  bmr: number;
  tdee: number;
  activityLevel: ActivityLevel;
  activityMultiplier: number;
  primaryGoal: Goal;
  secondaryGoals: Goal[];
  experienceLevel: ExperienceLevel;
  trainingFrequencyPerWeek: number;
  trainingLocation: TrainingLocation;
  availableEquipment: Equipment[];
  dietaryPattern: DietaryPattern;
  allergies: Allergy[];
  requiresMedicalClearance: boolean;
  contraindications: string[];
  recommendedIntensity: RecommendedIntensity;
  units: 'metric';
}

/** Assessment aggregate as exposed by the API (Packet 003 §14). */
export interface Assessment {
  id: string;
  status: AssessmentStatus;
  currentVersion: number;
  answers: AssessmentAnswers;
  profile: FitnessProfile | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A single immutable version in the assessment history. */
export interface AssessmentVersionSummary {
  version: number;
  createdAt: string;
  profile: FitnessProfile;
}
