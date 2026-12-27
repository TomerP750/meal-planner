import type { CatalogFood } from '../../../../generated/prisma/client';
import type { GeneratedMeal } from '../../ai/meal-plan-llm.schemas';
import { toMealItem } from '../../mappers/meal-item.mapper';
import type { MealItem, SizedMeal } from '../../meal-plans.types';
import { calculateMealNutritionValues } from './calculate-totals';

type FoodPortion = { food: CatalogFood; quantity: number };

/**
 * Resizes the AI's meals to the calorie target.
 * Example, for a target of 690 kcal:
 *   AI's meal:  100 g chicken + 50 g rice  = 345 kcal
 *   result:     200 g chicken + 100 g rice = 690 kcal
 */
export function calculatePortions(
  generatedMeals: GeneratedMeal[],
  foods: CatalogFood[],
  mealKcalTarget: number,
): SizedMeal[] {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  return generatedMeals.map((meal) => {
    const portions = findMealPortions(meal, foodsById);
    const scale = calculateScale(portions, mealKcalTarget);
    const items = portions.map((portion) => toScaledMealItem(portion, scale));
    return { mealTime: meal.mealTime, name: meal.name, items };
  });
}

// { foodId: 'chicken-id', quantity: 100 } → { food: the whole chicken row, quantity: 100 }
function findMealPortions(
  meal: GeneratedMeal,
  foodsById: Map<string, CatalogFood>,
): FoodPortion[] {
  return meal.items.map((item) => ({
    food: findOfferedFood(foodsById, item.foodId),
    quantity: item.quantity,
  }));
}

// 690 kcal wanted / 345 kcal suggested = 2, so every quantity is doubled.
function calculateScale(
  portions: FoodPortion[],
  mealKcalTarget: number,
): number {
  const suggestedItems = portions.map((portion) =>
    toMealItem(portion.food, portion.quantity),
  );
  const suggestedKcal = calculateMealNutritionValues({
    items: suggestedItems,
  }).kcal;
  return suggestedKcal > 0 ? mealKcalTarget / suggestedKcal : 1;
}

// 100 g chicken with a scale of 2 → a meal item of 200 g chicken
function toScaledMealItem(portion: FoodPortion, scale: number): MealItem {
  const scaledQuantity = roundToAllowedPortion(
    portion.food,
    portion.quantity * scale,
  );
  return toMealItem(portion.food, scaledQuantity);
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
