import { Prisma, type PlannedMealItem } from '../../../generated/prisma/client';
import type { NutritionTotals } from '../meal-plans.schemas';

const GRAMS_PER_NUTRITION_BASE = 100;

const ZERO_NUTRITION: NutritionTotals = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };

/** The fields nutrition needs: how the food is measured, its nutrition per basis, and the quantity. */
export type NutritionAmounts = Pick<
  PlannedMealItem,
  'measuredPer' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'quantity'
>;

/** The item fields the totals need: its snapshot and quantity. */
type ItemAmounts = NutritionAmounts & Pick<PlannedMealItem, 'price' | 'priceQuantity'>;

/**
 * Calories and macros eaten for one item. Nutrition is stored per 100 g for
 * PER_100G foods (quantity in grams) and per unit for PER_UNIT foods (quantity in units).
 */
export function calculateItemNutrition(item: NutritionAmounts): NutritionTotals {
  const servings = item.measuredPer === 'PER_100G' ? item.quantity / GRAMS_PER_NUTRITION_BASE : item.quantity;
  return {
    kcal: item.kcal * servings,
    proteinG: item.proteinG * servings,
    carbsG: item.carbsG * servings,
    fatG: item.fatG * servings,
  };
}

/** Cost of the quantity eaten: price × quantity / priceQuantity, kept as an exact Decimal. */
export function calculateItemCost(item: ItemAmounts): Prisma.Decimal {
  return item.price.mul(item.quantity).div(item.priceQuantity);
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

export function sumCosts(costs: Prisma.Decimal[]): Prisma.Decimal {
  return costs.reduce((sum, next) => sum.add(next), new Prisma.Decimal(0));
}
