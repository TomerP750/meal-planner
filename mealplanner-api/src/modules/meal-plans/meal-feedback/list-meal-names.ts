import type { MealPlanEntity } from '../meal-plans.repository';

// A week repeats meals, so each name is listed once.
export function listMealNames(plan: MealPlanEntity): string[] {
  const mealNames = plan.plannedMeals.flatMap(({ name }) =>
    name ? [name] : [],
  );
  return [...new Set(mealNames)];
}
