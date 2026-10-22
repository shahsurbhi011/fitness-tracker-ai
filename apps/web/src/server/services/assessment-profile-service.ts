import { ACTIVITY_MULTIPLIERS, CLEARANCE_CONDITIONS, PROFILE_VERSION } from '@fitness/config';
import type { BmiCategory, FitnessProfile, RecommendedIntensity } from '@fitness/types';
import type { AssessmentSubmitInput } from '@fitness/validation';

/**
 * Deterministic derivation of the normalized Fitness Profile (Packet 003 §13).
 * Pure and provider-independent — contains no AI.
 */
export interface AssessmentProfileService {
  derive(answers: AssessmentSubmitInput): FitnessProfile;
}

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

function bmiCategoryFor(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

export function createAssessmentProfileService(): AssessmentProfileService {
  return {
    derive(answers) {
      const age = ageFromDateOfBirth(answers.personal.dateOfBirth);
      const heightCm = answers.body.heightCm;
      const weightKg = answers.body.weightKg;
      const heightM = heightCm / 100;
      const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

      // Mifflin–St Jeor; `other` uses the mean of the male/female constants.
      const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
      const sexOffset =
        answers.personal.biologicalSex === 'male'
          ? 5
          : answers.personal.biologicalSex === 'female'
            ? -161
            : -78;
      const rawBmr = base + sexOffset;
      const bmr = Math.round(rawBmr);

      const activityMultiplier = ACTIVITY_MULTIPLIERS[answers.activity.dailyActivityLevel];
      const tdee = Math.round(rawBmr * activityMultiplier);

      const conditions = answers.medical.medicalConditions ?? [];
      const injuries = answers.medical.injuries ?? [];
      const clearanceSet: readonly string[] = CLEARANCE_CONDITIONS;
      const requiresMedicalClearance = conditions.some((c) => clearanceSet.includes(c));
      const contraindications = [
        ...conditions.map((c) => `condition:${c}`),
        ...injuries.map((i) => `injury:${i}`),
      ];

      let recommendedIntensity: RecommendedIntensity;
      if (requiresMedicalClearance || answers.experience.experienceLevel === 'beginner') {
        recommendedIntensity = 'low';
      } else if (answers.experience.experienceLevel === 'advanced') {
        recommendedIntensity = 'high';
      } else {
        recommendedIntensity = 'moderate';
      }

      return {
        profileVersion: PROFILE_VERSION,
        age,
        biologicalSex: answers.personal.biologicalSex,
        heightCm,
        weightKg,
        bmi,
        bmiCategory: bmiCategoryFor(bmi),
        bmr,
        tdee,
        activityLevel: answers.activity.dailyActivityLevel,
        activityMultiplier,
        primaryGoal: answers.goals.primaryGoal,
        secondaryGoals: answers.goals.secondaryGoals ?? [],
        experienceLevel: answers.experience.experienceLevel,
        trainingFrequencyPerWeek: answers.experience.trainingFrequencyPerWeek,
        trainingLocation: answers.equipment.trainingLocation,
        availableEquipment: answers.equipment.availableEquipment,
        dietaryPattern: answers.nutrition.dietaryPattern,
        allergies: answers.nutrition.allergies ?? [],
        requiresMedicalClearance,
        contraindications,
        recommendedIntensity,
        units: 'metric',
      };
    },
  };
}
