import type { CatalogFood } from '../../../../generated/prisma/client';
import type { GeneratedMeal } from '../../ai/meal-plan-llm.schemas';
import type { MealItem, SizedMeal } from '../../meal-plans.types';
import { calculateMealNutritionValues } from './calculate-totals';
import { toMealItem } from '../../mappers/meal-item.mapper';

export function calculatePortions(
  generatedMeals: GeneratedMeal[],
  foods: CatalogFood[],
  mealKcalTarget: number,
): SizedMeal[] {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  return generatedMeals.map((generatedMeal) => calculateMealPortions(generatedMeal, foodsById, mealKcalTarget));
}

function calculateMealPortions(
  { mealTime, name, items }: GeneratedMeal,
  foodsById: Map<string, CatalogFood>,
  mealKcalTarget: number,
): SizedMeal {
  const suggestedItems = items.map(({ foodId, quantity }) => toMealItem(getOfferedFood(foodsById, foodId), quantity));
  const scale = calculateScale(suggestedItems, mealKcalTarget);
  const sizedItems = items.map(({ foodId, quantity }) => {
    const food = getOfferedFood(foodsById, foodId);
    return toMealItem(food, roundToAllowedPortion(food, quantity * scale));
  });
  return { mealTime, name, items: sizedItems };
}

// The factor that brings the meal's calories to the target; 1 for a meal with no calories.
function calculateScale(items: MealItem[], mealKcalTarget: number): number {
  const { kcal } = calculateMealNutritionValues({ items });
  return kcal > 0 ? mealKcalTarget / kcal : 1;
}

// Rounds to the food's portion step, then keeps it between its min and max portion.
function roundToAllowedPortion(food: CatalogFood, quantity: number): number {
  const steppedQuantity = Math.round(quantity / food.portionStep) * food.portionStep;
  return Math.min(food.maxPortion, Math.max(food.minPortion, steppedQuantity));
}

function getOfferedFood(foodsById: Map<string, CatalogFood>, foodId: string): CatalogFood {
  const food = foodsById.get(foodId);
  if (!food) {
    throw new Error(`The generated meal names food ${foodId}, which was not offered`);
  }
  return food;
}
