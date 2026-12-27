import { Prisma } from '../../../../generated/prisma/client';
import type { NutritionValues } from '../../meal-plans.schemas';
import type { MealItem } from '../../meal-plans.types';

const GRAMS_PER_NUTRITION_BASE = 100;

const ZERO_NUTRITION_VALUES: NutritionValues = {
  kcal: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
};

// Nutrition is stored per 100 g or per unit, depending on the food.
export function calculateMealItemNutritionValues(
  mealItem: MealItem,
): NutritionValues {
  const servings =
    mealItem.measuredPer === 'PER_100G'
      ? mealItem.quantity / GRAMS_PER_NUTRITION_BASE
      : mealItem.quantity;
  return {
    kcal: mealItem.kcal * servings,
    proteinG: mealItem.proteinG * servings,
    carbsG: mealItem.carbsG * servings,
    fatG: mealItem.fatG * servings,
  };
}

export function sumNutritionValues(
  nutritionValues: NutritionValues[],
): NutritionValues {
  const totalNutritionValues = nutritionValues.reduce(
    (currentTotalNutrition, nextNutrition) => ({
      kcal: currentTotalNutrition.kcal + nextNutrition.kcal,
      proteinG: currentTotalNutrition.proteinG + nextNutrition.proteinG,
      carbsG: currentTotalNutrition.carbsG + nextNutrition.carbsG,
      fatG: currentTotalNutrition.fatG + nextNutrition.fatG,
    }),
    ZERO_NUTRITION_VALUES,
  );
  return totalNutritionValues;
}

export function calculateMealNutritionValues(meal: {
  items: MealItem[];
}): NutritionValues {
  return sumNutritionValues(meal.items.map(calculateMealItemNutritionValues));
}

export function calculateMealItemCost(mealItem: MealItem): Prisma.Decimal {
  return mealItem.price.mul(mealItem.quantity).div(mealItem.priceQuantity);
}

export function calculateMealsCost(
  meals: { items: MealItem[] }[],
): Prisma.Decimal {
  const allMealItems = meals.flatMap((meal) => meal.items);
  const totalMealsCost = allMealItems.reduce(
    (currentTotalCost, nextMealItem) =>
      currentTotalCost.add(calculateMealItemCost(nextMealItem)),
    new Prisma.Decimal(0),
  );
  return totalMealsCost;
}
