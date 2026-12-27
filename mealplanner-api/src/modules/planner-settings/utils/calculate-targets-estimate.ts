import {
  KCAL_PER_GRAM,
  type ActivityLevel,
  type BodyMeasurementsDto,
  type EquationOption,
  type NutritionValues,
} from '@mealplanner/shared';

export const TARGETS_ESTIMATE_METHOD_VERSION =
  'mifflin-st-jeor/activity-v1/macros-v1';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

const PROTEIN_GRAMS_PER_KG = 1.8;
const FAT_SHARE_OF_KCAL = 0.25;

const KCAL_PER_KG = 10;
const KCAL_PER_CM = 6.25;
const KCAL_PER_YEAR_OF_AGE = 5;
const EQUATION_CONSTANT_KCAL: Record<EquationOption, number> = {
  MALE: 5,
  FEMALE: -161,
};

export function calculateRestingKcal({
  weightKg,
  heightCm,
  age,
  equationOption,
}: Omit<BodyMeasurementsDto, 'activityLevel'>): number {
  return (
    KCAL_PER_KG * weightKg +
    KCAL_PER_CM * heightCm -
    KCAL_PER_YEAR_OF_AGE * age +
    EQUATION_CONSTANT_KCAL[equationOption]
  );
}

export function calculateMaintenanceKcal(
  restingKcal: number,
  activityLevel: ActivityLevel,
): number {
  return restingKcal * ACTIVITY_FACTORS[activityLevel];
}

export function suggestMacros(
  targetKcal: number,
  weightKg: number,
): Omit<NutritionValues, 'kcal'> {
  const proteinG = PROTEIN_GRAMS_PER_KG * weightKg;
  const proteinKcal = KCAL_PER_GRAM.protein * proteinG;
  const fatKcal = FAT_SHARE_OF_KCAL * targetKcal;
  const carbsKcal = targetKcal - proteinKcal - fatKcal;

  return {
    proteinG,
    carbsG: carbsKcal / KCAL_PER_GRAM.carbs,
    fatG: fatKcal / KCAL_PER_GRAM.fat,
  };
}
