import type {
  MealPlan,
  PlannedMeal,
  PlannedMealItem,
  PlannerSettings,
} from '../../generated/prisma/client';

// Without the two settings a saved plan doesn't have, so a plan can be used as settings too.
export type GenerationSettings = Omit<
  PlannerSettings,
  'avoidedAllergens' | 'isAutoGenerateEnabled'
>;

export type MealItem = Omit<PlannedMealItem, 'id' | 'plannedMealId'>;

export type CreateMealData = Omit<
  PlannedMeal,
  'id' | 'mealPlanId' | 'isConsumed'
> & { items: MealItem[] };

// A generated week, before it gets a date.
export type WeekPlanData = Omit<
  MealPlan,
  'id' | 'weekStartDate' | 'savedAt' | 'createdAt' | 'updatedAt'
> & {
  plannedMeals: CreateMealData[];
};
export type CreateMealPlanData = WeekPlanData & { weekStartDate: string };

// A meal with its final quantities, before it gets a day.
export type ResizedMeal = Omit<CreateMealData, 'dayIndex'>;

export type ReplaceMealData = Pick<CreateMealData, 'name' | 'items'>;

export type MealRef = { userId: string; mealPlanId: string; mealId: string };
