import type { CatalogFood } from '../../../../generated/prisma/client';
import type { GeneratedMealTemplate } from '../../ai/meal-plan-llm.schemas';
import { calculateMealItemNutritionValues, sumNutritionValues } from './calculate-totals';
import { toItemSnapshot } from '../meal-plan-builder';

/** One food of a meal and its calculated quantity, with the catalog row its snapshot will be taken from. */
export type MealPortion = { food: CatalogFood; quantity: number };

/** A meal template whose quantities are practical portions sized to the meal's calorie share. */
export type MealWithPortions = Pick<GeneratedMealTemplate, 'slot' | 'name'> & { items: MealPortion[] };

/** What the portions are calculated from: the offered foods and each meal's calorie share. */
type PortionTargets = {
  foods: CatalogFood[];
  mealKcalTarget: number;
};

/**
 * Sizes every meal to its calorie share. The LLM's quantities are rough, so each meal is
 * scaled by one factor (keeping the model's mix of foods), then every quantity is
 * rounded to its food's portion step and kept between its min and max portion. Clamping
 * can leave a meal off its share; the plan shows each day's totals next to the targets.
 * @throws Error when a template names a food that is not in `foods`; the answer schema
 * allows only offered ids, so this means a bug in the caller.
 */
export function calculatePortions(templates: GeneratedMealTemplate[],{ foods, mealKcalTarget }: PortionTargets,
): MealWithPortions[] {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  return templates.map((template) => calculateMealPortions(template, foodsById, mealKcalTarget));
}

function calculateMealPortions(
  { slot, name, items }: GeneratedMealTemplate,
  foodsById: Map<string, CatalogFood>,
  mealKcalTarget: number,
): MealWithPortions {
  const suggestedItems = items.map(({ foodId, quantity }) => ({ food: findFood(foodsById, foodId), quantity }));
  const scale = calculateScale(suggestedItems, mealKcalTarget);
  return {
    slot,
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
