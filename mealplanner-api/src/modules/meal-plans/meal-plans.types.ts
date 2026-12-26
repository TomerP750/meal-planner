import type { MealPlan, PlannedMeal, PlannedMealItem, PlannerSettings } from '../../generated/prisma/client';

// Without the two settings a saved plan doesn't have, so a plan can be used as settings too.
export type GenerationSettings = Omit<PlannerSettings, 'avoidedAllergens' | 'isAutoGenerateEnabled'>;

/** One food in a meal, with its quantity, nutrition and price. */
export type MealItem = Omit<PlannedMealItem, 'id' | 'plannedMealId'>;

export type CreateMealData = Omit<PlannedMeal, 'id' | 'mealPlanId' | 'isConsumed'> & { items: MealItem[] };
/** A generated week, before it is known which week it is for. */
export type WeekPlanData = Omit<MealPlan, 'id' | 'weekStartDate' | 'savedAt' | 'createdAt' | 'updatedAt'> & {
  plannedMeals: CreateMealData[];
};
export type CreateMealPlanData = WeekPlanData & { weekStartDate: string };

// A meal with its final quantities, before it gets a day.
export type SizedMeal = Omit<CreateMealData, 'dayIndex'>;

/** A swap changes only the meal's name and items. */
export type ReplaceMealData = Pick<CreateMealData, 'name' | 'items'>;

/** One meal of one of the user's plans, as the meal routes address it. */
export type MealRef = { userId: string; mealPlanId: string; mealId: string };
