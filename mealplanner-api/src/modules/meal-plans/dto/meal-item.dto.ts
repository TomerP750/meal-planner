import type { PlannedMeal, PlannedMealItem } from '../../../generated/prisma/client';

export type NewMealItem = Omit<PlannedMealItem, 'id' | 'plannedMealId'>;
export type NewMeal = Omit<PlannedMeal, 'id' | 'mealPlanId' | 'isConsumed'> & { items: NewMealItem[] };

/** A swap changes only the meal's name and items. */
export type MealReplacement = Pick<NewMeal, 'name' | 'items'>;

/** One meal of one of the user's plans, as the meal routes address it. */
export type MealRef = { userId: string; mealPlanId: string; mealId: string };
