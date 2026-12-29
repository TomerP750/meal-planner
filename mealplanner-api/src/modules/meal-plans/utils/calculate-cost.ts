import { Prisma } from '../../../generated/prisma/client';
import type { MealItem } from '../meal-plans.types';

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
