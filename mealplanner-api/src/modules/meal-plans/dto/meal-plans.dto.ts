import type { MealPlan, PlannedMeal, PlannedMealItem, Prisma } from '../../../generated/prisma/client';

// A meal with its items, in name order.
export const plannedMealItemsInclude = {
  items: { orderBy: { name: 'asc' } },
} satisfies Prisma.PlannedMealInclude;

// A plan with its meals in day and slot order (slots sort in enum order:
// breakfast first, snack last) and each meal's items.
export const mealPlanDetailsInclude = {
  plannedMeals: {
    orderBy: [{ dayIndex: 'asc' }, { slot: 'asc' }],
    include: plannedMealItemsInclude,
  },
} satisfies Prisma.MealPlanInclude;

export type MealPlanWithMeals = Prisma.MealPlanGetPayload<{ include: typeof mealPlanDetailsInclude }>;
export type PlannedMealWithItems = Prisma.PlannedMealGetPayload<{ include: typeof plannedMealItemsInclude }>;
export type PlannedMealItemRecord = PlannedMealWithItems['items'][number];

/** A new plan item: the catalog food's snapshot and the quantity. */
export type CreatePlannedMealItemData = Pick<
  PlannedMealItem,
  'catalogFoodId' | 'name' | 'category' | 'measuredPer' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'price' | 'priceQuantity' | 'quantity'
>;

/** A new meal of one day, with its items. */
export type CreatePlannedMealData = Pick<PlannedMeal, 'dayIndex' | 'slot' | 'name'> & {
  items: CreatePlannedMealItemData[];
};

/** A swapped meal's new name and items; its day and slot stay the same. */
export type ReplacePlannedMealData = Pick<CreatePlannedMealData, 'name' | 'items'>;

/** A new plan: its owner and week, the settings snapshot it was built for, and its meals. */
export type CreateMealPlanData = Pick<
  MealPlan,
  | 'userId'
  | 'weekStartDate'
  | 'goalType'
  | 'targetKcal'
  | 'proteinG'
  | 'carbsG'
  | 'fatG'
  | 'weeklyBudget'
  | 'mealsPerDay'
  | 'includeSnack'
  | 'dietType'
  | 'varietyStyle'
> & { plannedMeals: CreatePlannedMealData[] };

/** One meal of one of the user's plans, as the meal routes address it. */
export type PlannedMealRef = { userId: string; mealPlanId: string; mealId: string };
