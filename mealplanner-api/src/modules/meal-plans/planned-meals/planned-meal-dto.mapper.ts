import type {
  MealRating,
  PlannedMealItem,
} from '../../../generated/prisma/client';
import type { RatingsByMealName } from '../meal-feedback/meal-feedback.service';
import type { PlannedMealEntity } from '../meal-plans.repository';
import type { PlannedMealDto, PlannedMealItemDto } from '../meal-plans.schemas';
import {
  calculateMealItemCost,
  calculateMealItemNutritionValues,
  calculateMealsCost,
  sumNutritionValues,
} from '../utils/calculations/calculate-totals';

export function toPlannedMealDto(
  meal: PlannedMealEntity,
  ratings: RatingsByMealName,
): PlannedMealDto {
  const items = meal.items.map(toPlannedMealItemDto);
  return {
    id: meal.id,
    mealTime: meal.mealTime,
    name: meal.name,
    isConsumed: meal.isConsumed,
    rating: findMealRating(meal.name, ratings),
    items,
    totals: sumNutritionValues(items.map((item) => item.totals)),
    cost: calculateMealsCost([meal]).toString(),
  };
}

function findMealRating(
  mealName: string | null,
  ratings: RatingsByMealName,
): MealRating {
  if (!mealName) {
    return 'NEUTRAL';
  }
  return ratings.get(mealName) ?? 'NEUTRAL';
}

function toPlannedMealItemDto(item: PlannedMealItem): PlannedMealItemDto {
  return {
    id: item.id,
    catalogFoodId: item.catalogFoodId,
    name: item.name,
    category: item.category,
    measuredPer: item.measuredPer,
    kcal: item.kcal,
    proteinG: item.proteinG,
    carbsG: item.carbsG,
    fatG: item.fatG,
    price: item.price.toString(),
    priceQuantity: item.priceQuantity,
    quantity: item.quantity,
    totals: calculateMealItemNutritionValues(item),
    cost: calculateMealItemCost(item).toString(),
  };
}
