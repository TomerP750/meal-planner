import { z } from 'zod';
import type { MealTime } from '../../../generated/prisma/client';

// Column PlannedMeal.name is VarChar(100).
export const MEAL_NAME_MAX_LENGTH = 100;
const ITEMS_PER_MEAL_MAX = 5;

function buildGeneratedMealSchema(offeredFoodIds: string[], mealTimes: MealTime[]) {
  return z.strictObject({
    mealTime: z.enum(mealTimes).describe('The mealtime this meal is for.'),
    name: z.string().min(1).max(MEAL_NAME_MAX_LENGTH).describe('A short dish name, for example "Chicken rice bowl".'),
    items: z
      .array(
        z.strictObject({
          foodId: z.enum(offeredFoodIds).describe('The id of a food from the food list.'),
          quantity: z
            .number()
            .positive()
            .describe('Grams for foods measured per 100 g, whole or half units for foods measured per unit.'),
        }),
      )
      .min(1)
      .max(ITEMS_PER_MEAL_MAX)
      .describe('The foods in this meal.'),
  });
}

export type GeneratedMeal = z.infer<ReturnType<typeof buildGeneratedMealSchema>>;

export function buildGeneratedMealsSchema(offeredFoodIds: string[], mealTimes: MealTime[], mealsPerMealTime: number) {
  return z.strictObject({
    meals: z
      .array(buildGeneratedMealSchema(offeredFoodIds, mealTimes))
      .min(1)
      .describe('The requested number of different meals for every mealtime.')
      .superRefine((meals, context) => {
        for (const mealTime of mealTimes) {
          const mealCount = meals.filter((meal) => meal.mealTime === mealTime).length;
          if (mealCount !== mealsPerMealTime) {
            context.addIssue({ code: 'custom', message: `${mealTime} has ${mealCount} meals; write exactly ${mealsPerMealTime}.` });
          }
        }
      }),
  });
}

// Structured output needs an object at the root, so the meal is wrapped.
export function buildSwappedMealSchema(offeredFoodIds: string[], mealTime: MealTime) {
  return z.strictObject({
    meal: buildGeneratedMealSchema(offeredFoodIds, [mealTime]).describe('The one new meal for the requested mealtime.'),
  });
}
