import {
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

export type FieldType = 'date' | 'text' | 'number' | 'boolean' | 'select' | 'multiselect';

export interface FieldDef {
  name: string; // dotted RHF path, e.g. "personal.dateOfBirth"
  label: string;
  type: FieldType;
  options?: ReadonlyArray<string | number>;
  required?: boolean; // required at submission
  help?: string;
}

export interface StepDef {
  section: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

/** Wizard steps (Packet 003 §6, §7). Order mirrors the assessment sections. */
export const ASSESSMENT_STEPS: StepDef[] = [
  {
    section: 'personal',
    title: 'Personal Information',
    fields: [
      { name: 'personal.dateOfBirth', label: 'Date of birth', type: 'date', required: true },
      {
        name: 'personal.biologicalSex',
        label: 'Biological sex',
        type: 'select',
        options: BIOLOGICAL_SEXES,
        required: true,
      },
    ],
  },
  {
    section: 'body',
    title: 'Body Metrics',
    description: 'Values are stored in metric units.',
    fields: [
      {
        name: 'body.measurementSystem',
        label: 'Measurement system',
        type: 'select',
        options: MEASUREMENT_SYSTEMS,
        required: true,
      },
      { name: 'body.heightCm', label: 'Height (cm)', type: 'number', required: true },
      { name: 'body.weightKg', label: 'Weight (kg)', type: 'number', required: true },
      { name: 'body.targetWeightKg', label: 'Target weight (kg)', type: 'number' },
      { name: 'body.bodyFatPercentage', label: 'Body fat %', type: 'number' },
    ],
  },
  {
    section: 'goals',
    title: 'Goals',
    fields: [
      {
        name: 'goals.primaryGoal',
        label: 'Primary goal',
        type: 'select',
        options: GOALS,
        required: true,
      },
      {
        name: 'goals.secondaryGoals',
        label: 'Secondary goals (max 3)',
        type: 'multiselect',
        options: GOALS,
      },
      { name: 'goals.targetTimeframeWeeks', label: 'Target timeframe (weeks)', type: 'number' },
      {
        name: 'goals.motivationLevel',
        label: 'Motivation',
        type: 'select',
        options: MOTIVATION_LEVELS,
      },
    ],
  },
  {
    section: 'activity',
    title: 'Activity Level',
    fields: [
      {
        name: 'activity.dailyActivityLevel',
        label: 'Daily activity level',
        type: 'select',
        options: ACTIVITY_LEVELS,
        required: true,
      },
      {
        name: 'activity.occupationType',
        label: 'Occupation type',
        type: 'select',
        options: OCCUPATION_TYPES,
      },
      {
        name: 'activity.stepsPerDayBand',
        label: 'Steps per day',
        type: 'select',
        options: STEPS_BANDS,
      },
    ],
  },
  {
    section: 'experience',
    title: 'Exercise Experience',
    fields: [
      {
        name: 'experience.experienceLevel',
        label: 'Experience level',
        type: 'select',
        options: EXPERIENCE_LEVELS,
        required: true,
      },
      {
        name: 'experience.trainingFrequencyPerWeek',
        label: 'Sessions per week',
        type: 'number',
        required: true,
      },
      {
        name: 'experience.preferredWorkoutDurationMin',
        label: 'Preferred duration (min)',
        type: 'select',
        options: WORKOUT_DURATIONS,
      },
      {
        name: 'experience.familiarActivities',
        label: 'Familiar activities',
        type: 'multiselect',
        options: ACTIVITIES,
      },
    ],
  },
  {
    section: 'medical',
    title: 'Medical & Safety',
    fields: [
      {
        name: 'medical.hasMedicalConditions',
        label: 'I have medical conditions',
        type: 'boolean',
        required: true,
      },
      {
        name: 'medical.medicalConditions',
        label: 'Conditions',
        type: 'multiselect',
        options: MEDICAL_CONDITIONS,
      },
      { name: 'medical.injuries', label: 'Injuries', type: 'multiselect', options: INJURIES },
      { name: 'medical.takesMedication', label: 'I take medication', type: 'boolean' },
      {
        name: 'medical.safetyAcknowledged',
        label: 'I understand the safety guidance and consult a professional when needed',
        type: 'boolean',
        required: true,
      },
    ],
  },
  {
    section: 'equipment',
    title: 'Equipment',
    fields: [
      {
        name: 'equipment.trainingLocation',
        label: 'Training location',
        type: 'select',
        options: TRAINING_LOCATIONS,
        required: true,
      },
      {
        name: 'equipment.availableEquipment',
        label: 'Available equipment',
        type: 'multiselect',
        options: EQUIPMENT,
        required: true,
      },
    ],
  },
  {
    section: 'nutrition',
    title: 'Nutrition Preferences',
    fields: [
      {
        name: 'nutrition.dietaryPattern',
        label: 'Dietary pattern',
        type: 'select',
        options: DIETARY_PATTERNS,
        required: true,
      },
      { name: 'nutrition.allergies', label: 'Allergies', type: 'multiselect', options: ALLERGIES },
      { name: 'nutrition.mealsPerDay', label: 'Meals per day', type: 'number' },
      { name: 'nutrition.dislikedFoods', label: 'Disliked foods', type: 'text' },
    ],
  },
  {
    section: 'lifestyle',
    title: 'Lifestyle & Schedule',
    fields: [
      { name: 'lifestyle.sleepHoursPerNight', label: 'Sleep (hours/night)', type: 'number' },
      {
        name: 'lifestyle.stressLevel',
        label: 'Stress level',
        type: 'select',
        options: STRESS_LEVELS,
      },
      {
        name: 'lifestyle.preferredWorkoutDays',
        label: 'Preferred days',
        type: 'multiselect',
        options: WEEKDAYS,
      },
      {
        name: 'lifestyle.preferredWorkoutTime',
        label: 'Preferred time',
        type: 'select',
        options: WORKOUT_TIMES,
      },
    ],
  },
  {
    section: 'review',
    title: 'Review & Submit',
    description: 'Review your answers, then submit.',
    fields: [
      {
        name: 'review.termsAccepted',
        label: 'I accept the terms',
        type: 'boolean',
        required: true,
      },
    ],
  },
];

/** Human-friendly label for an enum option value. */
export function formatOption(value: string | number): string {
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
