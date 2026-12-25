import { Prisma } from '../../../../generated/prisma/client';
import type { NutritionTotals } from '../../meal-plans.schemas';
import type { MealItem } from '../../meal-plans.types';

const GRAMS_PER_NUTRITION_BASE = 100;

const ZERO_NUTRITION: NutritionTotals = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };

// Nutrition is stored per 100 g or per unit, depending on the food.
export function calculateItemNutrition(item: MealItem): NutritionTotals {
  const servings = item.measuredPer === 'PER_100G' ? item.quantity / GRAMS_PER_NUTRITION_BASE : item.quantity;
  return {
    kcal: item.kcal * servings,
    proteinG: item.proteinG * servings,
    carbsG: item.carbsG * servings,
    fatG: item.fatG * servings,
  };
}

export function sumNutrition(totals: NutritionTotals[]): NutritionTotals {
  return totals.reduce(
    (sum, next) => ({
      kcal: sum.kcal + next.kcal,
      proteinG: sum.proteinG + next.proteinG,
      carbsG: sum.carbsG + next.carbsG,
      fatG: sum.fatG + next.fatG,
    }),
    ZERO_NUTRITION,
  );
}

export function calculateItemCost(item: MealItem): Prisma.Decimal {
  return item.price.mul(item.quantity).div(item.priceQuantity);
}

export function calculateMealsCost(meals: { items: MealItem[] }[]): Prisma.Decimal {
  let totalCost = new Prisma.Decimal(0);
  for (const meal of meals) {
    for (const item of meal.items) {
      totalCost = totalCost.add(calculateItemCost(item));
    }
  }
  return totalCost;
}
