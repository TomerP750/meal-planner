import { mealTimeCount } from '@mealplanner/shared';
import type { CatalogFood } from '../../../../generated/prisma/client';
import type { GeneratedMeal } from '../llm/meal-plan-llm.schemas';
import { toMealItem } from './meal-item.mapper';
import type { GenerationSettings, ResizedMeal } from '../../meal-plans.types';
import { calculateMealNutritionValues } from '../../utils/calculate-nutrition';

export function calculateMealKcalTarget(settings: GenerationSettings): number {
  return (
    settings.targetKcal /
    mealTimeCount(settings.mealsPerDay, settings.includeSnack)
  );
}

/**
 * Resizes the AI's meals to the calorie target.
 * Example, for a target of 690 kcal:
 *   AI's meal:  100 g chicken + 50 g rice  = 345 kcal
 *   scale:      690 / 345 = 2, so every quantity is doubled
 *   result:     200 g chicken + 100 g rice = 690 kcal
 */
export function resizeMealsToKcalTarget(
  generatedMeals: GeneratedMeal[],
  foods: CatalogFood[],
  mealKcalTarget: number,
): ResizedMeal[] {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  return generatedMeals.map((meal) => {
    const portions = meal.items.map(({ foodId, quantity }) => ({
      food: findOfferedFood(foodsById, foodId),
      quantity,
    }));

    const suggestedItems = portions.map(({ food, quantity }) =>
      toMealItem(food, quantity),
    );
    const suggestedKcal = calculateMealNutritionValues({
      items: suggestedItems,
    }).kcal;
    const scale = suggestedKcal > 0 ? mealKcalTarget / suggestedKcal : 1;

    const items = portions.map(({ food, quantity }) =>
      toMealItem(food, roundToAllowedPortion(food, quantity * scale)),
    );
    return { mealTime: meal.mealTime, name: meal.name, items };
  });
}

// Chicken comes in steps of 25 g, from 100 g to 300 g: 190 g → 200 g, 340 g → 300 g, 60 g → 100 g
function roundToAllowedPortion(food: CatalogFood, quantity: number): number {
  const steppedQuantity =
    Math.round(quantity / food.portionStep) * food.portionStep;
  return Math.min(food.maxPortion, Math.max(food.minPortion, steppedQuantity));
}

function findOfferedFood(
  foodsById: Map<string, CatalogFood>,
  foodId: string,
): CatalogFood {
  const offeredFood = foodsById.get(foodId);
  if (!offeredFood) {
    throw new Error(
      `The generated meal names food ${foodId}, which was not offered`,
    );
  }
  return offeredFood;
}
