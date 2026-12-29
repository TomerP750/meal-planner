import { z } from 'zod';
import type { MealTime } from '../../../../generated/prisma/client';

// Column PlannedMeal.name is VarChar(100).
export const MEAL_NAME_MAX_LENGTH = 100;
const ITEMS_PER_MEAL_MAX = 5;

function buildOneMealSchema(offeredFoodIds: string[], mealTimes: MealTime[]) {
  return z.strictObject({
    mealTime: z.enum(mealTimes).describe('The mealtime this meal is for.'),
    name: z
      .string()
      .min(1)
      .max(MEAL_NAME_MAX_LENGTH)
      .describe('A short dish name, for example "Chicken rice bowl".'),
    items: z
      .array(
        z.strictObject({
          foodId: z
            .enum(offeredFoodIds)
            .describe('The id of a food from the food list.'),
          quantity: z
            .number()
            .positive()
            .describe(
              'Grams for foods measured per 100 g, whole or half units for foods measured per unit.',
            ),
        }),
      )
      .min(1)
      .max(ITEMS_PER_MEAL_MAX)
      .describe('The foods in this meal.'),
  });
}

export type GeneratedMeal = z.infer<ReturnType<typeof buildOneMealSchema>>;

export function buildGeneratedMealsSchema(
  offeredFoodIds: string[],
  mealTimes: MealTime[],
  mealsPerMealTime: number,
) {
  return z.strictObject({
    meals: z
      .array(buildOneMealSchema(offeredFoodIds, mealTimes))
      .min(1)
      .describe('The requested number of different meals for every mealtime.')
      .refine(
        (meals) => hasRightMealCount(meals, mealTimes, mealsPerMealTime),
        {
          message: `Every mealtime needs exactly ${mealsPerMealTime} meals.`,
        },
      ),
  });
}

function hasRightMealCount(
  meals: GeneratedMeal[],
  mealTimes: MealTime[],
  mealsPerMealTime: number,
): boolean {
  return mealTimes.every(
    (mealTime) => countMealsForMealTime(meals, mealTime) === mealsPerMealTime,
  );
}

function countMealsForMealTime(
  meals: GeneratedMeal[],
  mealTime: MealTime,
): number {
  return meals.filter((meal) => meal.mealTime === mealTime).length;
}
