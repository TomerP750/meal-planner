import type { CatalogFood } from '../../../../generated/prisma/client';
import type { MealItem } from '../../meal-plans.types';

/** Copies the catalog food into the item, so later catalog changes never alter the plan. */
export function toMealItem(food: CatalogFood, quantity: number): MealItem {
  return {
    catalogFoodId: food.id,
    name: food.name,
    category: food.category,
    measuredPer: food.measuredPer,
    kcal: food.kcal,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    price: food.estimatedPrice,
    priceQuantity: food.estimatedPriceQuantity,
    quantity,
  };
}
