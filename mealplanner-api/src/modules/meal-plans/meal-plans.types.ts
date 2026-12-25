import type { MealPlan, PlannedMeal, PlannedMealItem } from '../../generated/prisma/client';

/** One food in a meal, with its quantity, nutrition and price. */
export type MealItem = Omit<PlannedMealItem, 'id' | 'plannedMealId'>;

export type CreateMealData = Omit<PlannedMeal, 'id' | 'mealPlanId' | 'isConsumed'> & { items: MealItem[] };
export type CreateMealPlanData = Omit<MealPlan, 'id' | 'savedAt' | 'createdAt' | 'updatedAt'> & {
  plannedMeals: CreateMealData[];
};

/** A swap changes only the meal's name and items. */
export type ReplaceMealData = Pick<CreateMealData, 'name' | 'items'>;

/** One meal of one of the user's plans, as the meal routes address it. */
export type MealRef = { userId: string; mealPlanId: string; mealId: string };
