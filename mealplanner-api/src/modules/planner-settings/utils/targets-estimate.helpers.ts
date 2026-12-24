import { KCAL_PER_GRAM, type ActivityLevel, type EquationOption } from '@mealplanner/shared';

// Calorie and macro estimate (PRD FR-3, FR-3a). Pure functions at full precision;
// only the web app rounds, for display.

// Bump when the equation, ACTIVITY_FACTORS or the macro split changes, so saved
// plans can tell which method produced their targets.
export const TARGETS_ESTIMATE_METHOD_VERSION = 'mifflin-st-jeor/activity-v1/macros-v1';

// Common published multipliers for maintenance energy. Assumptions, not part of
// Mifflin–St Jeor; never guessed for a missing level (the type requires one).
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

const PROTEIN_GRAMS_PER_KG = 1.8;
const FAT_SHARE_OF_KCAL = 0.25;

const EQUATION_CONSTANT_KCAL: Record<EquationOption, number> = { MALE: 5, FEMALE: -161 };

type RestingKcalInputs = { weightKg: number; heightCm: number; age: number; equationOption: EquationOption };

export function calculateRestingKcal({ weightKg, heightCm, age, equationOption }: RestingKcalInputs): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + EQUATION_CONSTANT_KCAL[equationOption];
}

export function calculateMaintenanceKcal(restingKcal: number, activityLevel: ActivityLevel): number {
  return restingKcal * ACTIVITY_FACTORS[activityLevel];
}

type SuggestedMacros = { proteinG: number; carbsG: number; fatG: number };


export function suggestMacros(targetKcal: number, weightKg: number): SuggestedMacros {
  const proteinG = PROTEIN_GRAMS_PER_KG * weightKg;
  const fatG = (FAT_SHARE_OF_KCAL * targetKcal) / KCAL_PER_GRAM.fat;
  const carbsG = (targetKcal - KCAL_PER_GRAM.protein * proteinG - KCAL_PER_GRAM.fat * fatG) / KCAL_PER_GRAM.carbs;
  return { proteinG, carbsG, fatG };
}
