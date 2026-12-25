import type { CatalogFood } from '../../../../generated/prisma/client';
import type { GeneratedMeal } from '../../ai/meal-plan-llm.schemas';
import { calculateMealItemNutritionValues, sumNutritionValues } from './calculate-totals';
import { toItemSnapshot } from '../meal-plan-builder';

export type MealPortion = { food: CatalogFood; quantity: number };

export type MealWithPortions = Pick<GeneratedMeal, 'mealTime' | 'name'> & { items: MealPortion[] };

type PortionTargets = {
  foods: CatalogFood[];
  mealKcalTarget: number;
};


export function calculatePortions(generatedMeals: GeneratedMeal[], { foods, mealKcalTarget }: PortionTargets,
): MealWithPortions[] {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  return generatedMeals.map((generatedMeal) => calculateMealPortions(generatedMeal, foodsById, mealKcalTarget));
}

function calculateMealPortions(
  { mealTime, name, items }: GeneratedMeal,
  foodsById: Map<string, CatalogFood>,
  mealKcalTarget: number,
): MealWithPortions {
  const suggestedItems = items.map(({ foodId, quantity }) => ({ food: findFood(foodsById, foodId), quantity }));
  const scale = calculateScale(suggestedItems, mealKcalTarget);
  return {
    mealTime,
    name,
    items: suggestedItems.map(({ food, quantity }) => ({ food, quantity: roundAndClampPortion(food, quantity * scale) })),
  };
}

// The factor that brings the meal's calories to the target; 1 for a meal with no calories.
function calculateScale(items: MealPortion[], mealKcalTarget: number): number {
  const { kcal } = sumNutritionValues(items.map((item) => calculateMealItemNutritionValues(toItemSnapshot(item))));
  return kcal > 0 ? mealKcalTarget / kcal : 1;
}

// Rounds to the food's portion step, then keeps it between its min and max portion.
function roundAndClampPortion(food: CatalogFood, quantity: number): number {
  const steppedQuantity = Math.round(quantity / food.portionStep) * food.portionStep;
  return Math.min(food.maxPortion, Math.max(food.minPortion, steppedQuantity));
}

function findFood(foodsById: Map<string, CatalogFood>, foodId: string): CatalogFood {
  const food = foodsById.get(foodId);
  if (!food) {
    throw new Error(`Meal template names food ${foodId}, which was not offered`);
  }
  return food;
}
