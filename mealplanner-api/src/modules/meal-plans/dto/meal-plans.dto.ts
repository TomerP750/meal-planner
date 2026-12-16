import type { Prisma } from '../../../generated/prisma/client';

// A plan with its meals in day and slot order (slots sort in enum order:
// breakfast first, snack last) and each meal's items.
export const mealPlanDetailsInclude = {
  plannedMeals: {
    orderBy: [{ dayIndex: 'asc' }, { slot: 'asc' }],
    include: { items: { orderBy: { name: 'asc' } } },
  },
} satisfies Prisma.MealPlanInclude;

export type MealPlanWithMeals = Prisma.MealPlanGetPayload<{ include: typeof mealPlanDetailsInclude }>;
export type PlannedMealWithItems = MealPlanWithMeals['plannedMeals'][number];
export type PlannedMealItemRecord = PlannedMealWithItems['items'][number];
