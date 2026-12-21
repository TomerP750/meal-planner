import type { Prisma } from '../../../generated/prisma/client';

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

/** One meal of one of the user's plans, as the meal routes address it. */
export type PlannedMealRef = { userId: string; mealPlanId: string; mealId: string };
