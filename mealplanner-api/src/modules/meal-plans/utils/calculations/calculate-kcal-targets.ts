import { mealSlotCount } from '@mealplanner/shared';
import type { GenerationSettings } from '../../ai/meal-plan-llm.schemas';
import type { MealPlanEntity, PlannedMealEntity } from '../../meal-plans.repository';
import type { NutritionValues } from '../../meal-plans.schemas';
import { calculateMealItemNutritionValues, sumNutritionValues } from './calculate-totals';

const SWAPPED_MEAL_MIN_SHARE = 0.5;

// Each meal's even share of the daily calories (PRD FR-6).
export function calculateMealKcalTarget(settings: GenerationSettings): number {
  return settings.targetKcal / mealSlotCount(settings.mealsPerDay, settings.includeSnack);
}

// What the day still needs, but never under half an even share, so a day whose other
// meals already reach the target still gets a real meal.
export function calculateSwappedMealKcalTarget(settings: GenerationSettings, restOfDayKcal: number): number {
  const minimumKcal = calculateMealKcalTarget(settings) * SWAPPED_MEAL_MIN_SHARE;
  return Math.max(settings.targetKcal - restOfDayKcal, minimumKcal);
}

export function calculateRestOfDayTotals(plan: MealPlanEntity, swappedMeal: PlannedMealEntity): NutritionValues {
  const otherItems = plan.plannedMeals
    .filter(({ id, dayIndex }) => dayIndex === swappedMeal.dayIndex && id !== swappedMeal.id)
    .flatMap(({ items }) => items);
  return sumNutritionValues(otherItems.map(calculateMealItemNutritionValues));
}
