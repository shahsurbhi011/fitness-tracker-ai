/**
 * Shared test fixtures for the Workout Engine (Packet 004 Phase 2). Pure
 * in-memory catalog + templates + profile factory — no DB.
 */
import type { Exercise, FitnessProfile, WorkoutTemplate } from '@fitness/types';

export function makeProfile(overrides: Partial<FitnessProfile> = {}): FitnessProfile {
  return {
    profileVersion: '1.0',
    age: 30,
    biologicalSex: 'male',
    heightCm: 180,
    weightKg: 80,
    bmi: 24.7,
    bmiCategory: 'normal',
    bmr: 1780,
    tdee: 2760,
    activityLevel: 'moderately_active',
    activityMultiplier: 1.55,
    primaryGoal: 'build_muscle',
    secondaryGoals: [],
    experienceLevel: 'intermediate',
    trainingFrequencyPerWeek: 4,
    trainingLocation: 'gym',
    availableEquipment: ['full_gym'],
    dietaryPattern: 'omnivore',
    allergies: [],
    requiresMedicalClearance: false,
    contraindications: [],
    recommendedIntensity: 'moderate',
    units: 'metric',
    ...overrides,
  };
}

function ex(partial: Partial<Exercise> & Pick<Exercise, 'slug' | 'movementPattern'>): Exercise {
  return {
    id: `id-${partial.slug}`,
    name: partial.slug,
    primaryMuscles: [],
    secondaryMuscles: [],
    mechanics: 'compound',
    equipment: [],
    difficulty: 'beginner',
    isUnilateral: false,
    contraindicationTags: [],
    instructions: null,
    ...partial,
  } as Exercise;
}

/** Representative in-memory catalog covering every template pattern × tiers. */
export const CATALOG: Exercise[] = [
  // squat
  ex({
    slug: 'bodyweight-squat',
    movementPattern: 'squat',
    primaryMuscles: ['quads', 'glutes'],
    equipment: [],
    contraindicationTags: ['injury:knee'],
  }),
  ex({
    slug: 'barbell-back-squat',
    movementPattern: 'squat',
    primaryMuscles: ['quads', 'glutes'],
    equipment: ['barbell'],
    difficulty: 'intermediate',
    contraindicationTags: ['injury:knee', 'injury:back', 'condition:back_pain'],
  }),
  // hinge
  ex({
    slug: 'glute-bridge',
    movementPattern: 'hinge',
    primaryMuscles: ['glutes', 'hamstrings'],
    equipment: [],
  }),
  ex({
    slug: 'barbell-deadlift',
    movementPattern: 'hinge',
    primaryMuscles: ['hamstrings', 'glutes', 'back'],
    equipment: ['barbell'],
    difficulty: 'advanced',
    contraindicationTags: [
      'injury:back',
      'condition:back_pain',
      'condition:hypertension',
      'condition:heart_disease',
    ],
  }),
  ex({
    slug: 'dumbbell-romanian-deadlift',
    movementPattern: 'hinge',
    primaryMuscles: ['hamstrings', 'glutes'],
    equipment: ['dumbbells'],
    contraindicationTags: ['injury:back', 'condition:back_pain'],
  }),
  // lunge
  ex({
    slug: 'bodyweight-lunge',
    movementPattern: 'lunge',
    primaryMuscles: ['quads', 'glutes'],
    equipment: [],
    isUnilateral: true,
    contraindicationTags: ['injury:knee'],
  }),
  // horizontal_push
  ex({
    slug: 'push-up',
    movementPattern: 'horizontal_push',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
    equipment: [],
    contraindicationTags: ['injury:wrist'],
  }),
  ex({
    slug: 'barbell-bench-press',
    movementPattern: 'horizontal_push',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
    equipment: ['barbell', 'bench'],
    difficulty: 'intermediate',
    contraindicationTags: ['injury:shoulder'],
  }),
  ex({
    slug: 'dumbbell-triceps-extension',
    movementPattern: 'horizontal_push',
    primaryMuscles: ['triceps'],
    mechanics: 'isolation',
    equipment: ['dumbbells'],
    contraindicationTags: ['injury:shoulder', 'injury:wrist'],
  }),
  // vertical_push
  ex({
    slug: 'pike-push-up',
    movementPattern: 'vertical_push',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['triceps'],
    equipment: [],
    difficulty: 'intermediate',
    contraindicationTags: ['injury:shoulder', 'injury:wrist'],
  }),
  ex({
    slug: 'barbell-overhead-press',
    movementPattern: 'vertical_push',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['triceps'],
    equipment: ['barbell'],
    difficulty: 'intermediate',
    contraindicationTags: ['injury:shoulder', 'condition:hypertension', 'condition:heart_disease'],
  }),
  // horizontal_pull
  ex({
    slug: 'inverted-row',
    movementPattern: 'horizontal_pull',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps'],
    equipment: ['pull_up_bar'],
  }),
  ex({
    slug: 'one-arm-dumbbell-row',
    movementPattern: 'horizontal_pull',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps'],
    equipment: ['dumbbells', 'bench'],
    isUnilateral: true,
  }),
  ex({
    slug: 'dumbbell-biceps-curl',
    movementPattern: 'horizontal_pull',
    primaryMuscles: ['biceps'],
    mechanics: 'isolation',
    equipment: ['dumbbells'],
  }),
  // vertical_pull
  ex({
    slug: 'chin-up',
    movementPattern: 'vertical_pull',
    primaryMuscles: ['back', 'biceps'],
    equipment: ['pull_up_bar'],
    difficulty: 'intermediate',
  }),
  ex({
    slug: 'lat-pulldown',
    movementPattern: 'vertical_pull',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps'],
    equipment: ['full_gym'],
  }),
  // core
  ex({
    slug: 'plank',
    movementPattern: 'core',
    primaryMuscles: ['core'],
    mechanics: 'isolation',
    equipment: [],
  }),
  ex({
    slug: 'dead-bug',
    movementPattern: 'core',
    primaryMuscles: ['core'],
    mechanics: 'isolation',
    equipment: [],
  }),
  // cardio
  ex({
    slug: 'brisk-walk',
    movementPattern: 'cardio',
    primaryMuscles: ['full_body'],
    equipment: [],
  }),
];

function day(dayIndex: number, label: string, slots: WorkoutTemplate['days'][number]['slots']) {
  return { dayIndex, label, slots };
}

export const FULL_BODY_3DAY: WorkoutTemplate = {
  id: 't-fb',
  slug: 'full-body-3day',
  name: 'Full Body — 3 Day',
  splitType: 'full_body',
  daysPerWeek: 3,
  days: [0, 1, 2].map((i) =>
    day(i, `Full Body ${i}`, [
      {
        movementPattern: 'squat',
        targetMuscles: ['quads', 'glutes'],
        role: 'primary',
        setCount: 3,
      },
      {
        movementPattern: 'hinge',
        targetMuscles: ['hamstrings', 'glutes'],
        role: 'primary',
        setCount: 3,
      },
      {
        movementPattern: 'horizontal_push',
        targetMuscles: ['chest'],
        role: 'primary',
        setCount: 3,
      },
      { movementPattern: 'horizontal_pull', targetMuscles: ['back'], role: 'primary', setCount: 3 },
      { movementPattern: 'core', targetMuscles: ['core'], role: 'accessory', setCount: 2 },
    ]),
  ),
};

export const UPPER_LOWER_4DAY: WorkoutTemplate = {
  id: 't-ul',
  slug: 'upper-lower-4day',
  name: 'Upper / Lower — 4 Day',
  splitType: 'upper_lower',
  daysPerWeek: 4,
  days: [
    day(0, 'Upper A', [
      {
        movementPattern: 'horizontal_push',
        targetMuscles: ['chest'],
        role: 'primary',
        setCount: 4,
      },
      { movementPattern: 'vertical_pull', targetMuscles: ['back'], role: 'primary', setCount: 4 },
      {
        movementPattern: 'vertical_push',
        targetMuscles: ['shoulders'],
        role: 'accessory',
        setCount: 3,
      },
    ]),
    day(1, 'Lower A', [
      {
        movementPattern: 'squat',
        targetMuscles: ['quads', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
      {
        movementPattern: 'hinge',
        targetMuscles: ['hamstrings', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
      { movementPattern: 'core', targetMuscles: ['core'], role: 'accessory', setCount: 3 },
    ]),
    day(2, 'Upper B', [
      {
        movementPattern: 'horizontal_push',
        targetMuscles: ['chest'],
        role: 'primary',
        setCount: 4,
      },
      { movementPattern: 'horizontal_pull', targetMuscles: ['back'], role: 'primary', setCount: 4 },
    ]),
    day(3, 'Lower B', [
      {
        movementPattern: 'hinge',
        targetMuscles: ['hamstrings', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
      {
        movementPattern: 'squat',
        targetMuscles: ['quads', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
    ]),
  ],
};

export const PPL_6DAY: WorkoutTemplate = {
  id: 't-ppl',
  slug: 'push-pull-legs-6day',
  name: 'Push / Pull / Legs — 6 Day',
  splitType: 'push_pull_legs',
  daysPerWeek: 6,
  days: [
    day(0, 'Push A', [
      {
        movementPattern: 'horizontal_push',
        targetMuscles: ['chest'],
        role: 'primary',
        setCount: 4,
      },
    ]),
    day(1, 'Pull A', [
      { movementPattern: 'vertical_pull', targetMuscles: ['back'], role: 'primary', setCount: 4 },
    ]),
    day(2, 'Legs A', [
      {
        movementPattern: 'squat',
        targetMuscles: ['quads', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
    ]),
    day(3, 'Push B', [
      {
        movementPattern: 'horizontal_push',
        targetMuscles: ['chest'],
        role: 'primary',
        setCount: 4,
      },
    ]),
    day(4, 'Pull B', [
      { movementPattern: 'horizontal_pull', targetMuscles: ['back'], role: 'primary', setCount: 4 },
    ]),
    day(5, 'Legs B', [
      {
        movementPattern: 'hinge',
        targetMuscles: ['hamstrings', 'glutes'],
        role: 'primary',
        setCount: 4,
      },
    ]),
  ],
};

export const TEMPLATES: WorkoutTemplate[] = [FULL_BODY_3DAY, UPPER_LOWER_4DAY, PPL_6DAY];
