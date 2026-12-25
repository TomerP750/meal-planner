import type { MealPlanEntity } from '../meal-plans.repository';

export function listMealNames(plan: MealPlanEntity): string[] {
  return plan.plannedMeals.flatMap(({ name }) => (name ? [name] : []));
}
