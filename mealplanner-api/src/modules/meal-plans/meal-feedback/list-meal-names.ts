import type { MealPlanRow } from '../meal-plans.repository';

export function listMealNames(plan: MealPlanRow): string[] {
  return plan.plannedMeals.flatMap(({ name }) => (name ? [name] : []));
}
