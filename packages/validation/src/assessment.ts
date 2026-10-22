/**
 * Fitness Assessment validation schemas (Packet 003 §9).
 *
 * Two tiers share the same field definitions:
 *  - draft  : every field optional (lenient) — for PATCH /draft
 *  - submit : required fields + cross-field rules (strict) — for POST /submit
 *
 * Enum/limit values come from `@fitness/config` (single source of truth).
 */
import { z } from 'zod';
import {
  ACTIVITIES,
  ACTIVITY_LEVELS,
  ALLERGIES,
  ASSESSMENT_LIMITS as L,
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
  WORKOUT_TIMES,
} from '@fitness/config';

const workoutDuration = z.union([
  z.literal(15),
  z.literal(30),
  z.literal(45),
  z.literal(60),
  z.literal(90),
]);

function ageFromDateOfBirth(dateOfBirth: string): number {
  const birth = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDelta = today.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

// --- Draft sections (all optional) ------------------------------------------

const personalDraft = z
  .object({
    dateOfBirth: z.string().date().optional(),
    biologicalSex: z.enum(BIOLOGICAL_SEXES).optional(),
    timezone: z.string().min(1).optional(),
  })
  .strict();

const bodyDraft = z
  .object({
    measurementSystem: z.enum(MEASUREMENT_SYSTEMS).optional(),
    heightCm: z.number().min(L.heightCmMin).max(L.heightCmMax).optional(),
    weightKg: z.number().min(L.weightKgMin).max(L.weightKgMax).optional(),
    targetWeightKg: z.number().min(L.weightKgMin).max(L.weightKgMax).optional(),
    bodyFatPercentage: z.number().min(L.bodyFatMin).max(L.bodyFatMax).optional(),
  })
  .strict();

const goalsDraft = z
  .object({
    primaryGoal: z.enum(GOALS).optional(),
    secondaryGoals: z.array(z.enum(GOALS)).max(L.secondaryGoalsMax).optional(),
    targetTimeframeWeeks: z
      .number()
      .int()
      .min(L.timeframeWeeksMin)
      .max(L.timeframeWeeksMax)
      .optional(),
    motivationLevel: z.enum(MOTIVATION_LEVELS).optional(),
  })
  .strict();

const activityDraft = z
  .object({
    dailyActivityLevel: z.enum(ACTIVITY_LEVELS).optional(),
    occupationType: z.enum(OCCUPATION_TYPES).optional(),
    stepsPerDayBand: z.enum(STEPS_BANDS).optional(),
  })
  .strict();

const experienceDraft = z
  .object({
    experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
    trainingFrequencyPerWeek: z.number().int().min(L.frequencyMin).max(L.frequencyMax).optional(),
    preferredWorkoutDurationMin: workoutDuration.optional(),
    familiarActivities: z.array(z.enum(ACTIVITIES)).optional(),
  })
  .strict();

const medicalDraft = z
  .object({
    hasMedicalConditions: z.boolean().optional(),
    medicalConditions: z.array(z.enum(MEDICAL_CONDITIONS)).optional(),
    injuries: z.array(z.enum(INJURIES)).optional(),
    takesMedication: z.boolean().optional(),
    safetyAcknowledged: z.boolean().optional(),
  })
  .strict();

const equipmentDraft = z
  .object({
    trainingLocation: z.enum(TRAINING_LOCATIONS).optional(),
    availableEquipment: z.array(z.enum(EQUIPMENT)).optional(),
  })
  .strict();

const nutritionDraft = z
  .object({
    dietaryPattern: z.enum(DIETARY_PATTERNS).optional(),
    allergies: z.array(z.enum(ALLERGIES)).optional(),
    mealsPerDay: z.number().int().min(L.mealsMin).max(L.mealsMax).optional(),
    dislikedFoods: z.string().max(L.dislikedFoodsMax).optional(),
  })
  .strict();

const lifestyleDraft = z
  .object({
    sleepHoursPerNight: z.number().min(L.sleepHoursMin).max(L.sleepHoursMax).optional(),
    stressLevel: z.enum(STRESS_LEVELS).optional(),
    preferredWorkoutDays: z.array(z.enum(WEEKDAYS)).optional(),
    preferredWorkoutTime: z.enum(WORKOUT_TIMES).optional(),
  })
  .strict();

const reviewDraft = z.object({ termsAccepted: z.boolean().optional() }).strict();

/** PATCH /api/v1/assessments/{id}/draft — lenient partial answers. */
export const assessmentDraftSchema = z
  .object({
    personal: personalDraft.optional(),
    body: bodyDraft.optional(),
    goals: goalsDraft.optional(),
    activity: activityDraft.optional(),
    experience: experienceDraft.optional(),
    medical: medicalDraft.optional(),
    equipment: equipmentDraft.optional(),
    nutrition: nutritionDraft.optional(),
    lifestyle: lifestyleDraft.optional(),
    review: reviewDraft.optional(),
  })
  .strict();

// --- Submit sections (required + strict) ------------------------------------

const personalSubmit = personalDraft.required({ dateOfBirth: true, biologicalSex: true });

const bodySubmit = bodyDraft.required({
  measurementSystem: true,
  heightCm: true,
  weightKg: true,
});

const goalsSubmit = goalsDraft.required({ primaryGoal: true });

const activitySubmit = activityDraft.required({ dailyActivityLevel: true });

const experienceSubmit = experienceDraft.required({
  experienceLevel: true,
  trainingFrequencyPerWeek: true,
});

const medicalSubmit = z
  .object({
    hasMedicalConditions: z.boolean(),
    medicalConditions: z.array(z.enum(MEDICAL_CONDITIONS)).optional(),
    injuries: z.array(z.enum(INJURIES)).optional(),
    takesMedication: z.boolean().optional(),
    safetyAcknowledged: z.literal(true),
  })
  .strict();

const equipmentSubmit = z
  .object({
    trainingLocation: z.enum(TRAINING_LOCATIONS),
    availableEquipment: z.array(z.enum(EQUIPMENT)).min(1),
  })
  .strict();

const nutritionSubmit = nutritionDraft.required({ dietaryPattern: true });

const lifestyleSubmit = lifestyleDraft;

const reviewSubmit = z.object({ termsAccepted: z.literal(true) }).strict();

/** POST /api/v1/assessments/{id}/submit — strict, all required + cross-field rules. */
export const assessmentSubmitSchema = z
  .object({
    personal: personalSubmit,
    body: bodySubmit,
    goals: goalsSubmit,
    activity: activitySubmit,
    experience: experienceSubmit,
    medical: medicalSubmit,
    equipment: equipmentSubmit,
    nutrition: nutritionSubmit,
    lifestyle: lifestyleSubmit,
    review: reviewSubmit,
  })
  .strict()
  .superRefine((value, ctx) => {
    // FA-VAL-002: age 13–100
    if (value.personal.dateOfBirth) {
      const age = ageFromDateOfBirth(value.personal.dateOfBirth);
      if (age < L.ageMin || age > L.ageMax) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['personal', 'dateOfBirth'],
          message: `Age must be between ${L.ageMin} and ${L.ageMax}.`,
        });
      }
    }
    // FA-VAL-003: conditions required when flagged
    if (
      value.medical.hasMedicalConditions &&
      (!value.medical.medicalConditions || value.medical.medicalConditions.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['medical', 'medicalConditions'],
        message: 'Select at least one condition when medical conditions are indicated.',
      });
    }
    // FA-VAL-006: secondary goals distinct and exclude the primary goal
    const secondary = value.goals.secondaryGoals;
    if (secondary && secondary.length > 0) {
      if (new Set(secondary).size !== secondary.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['goals', 'secondaryGoals'],
          message: 'Secondary goals must be distinct.',
        });
      }
      if (secondary.includes(value.goals.primaryGoal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['goals', 'secondaryGoals'],
          message: 'Secondary goals cannot include the primary goal.',
        });
      }
    }
  });

/** Request body for PATCH /api/v1/assessments/{id}/draft. */
export const assessmentDraftRequestSchema = z.object({ answers: assessmentDraftSchema }).strict();

export type AssessmentDraftInput = z.infer<typeof assessmentDraftSchema>;
export type AssessmentSubmitInput = z.infer<typeof assessmentSubmitSchema>;
export type AssessmentDraftRequest = z.infer<typeof assessmentDraftRequestSchema>;
