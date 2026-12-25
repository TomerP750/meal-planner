import { DAYS_PER_WEEK } from '@mealplanner/shared';
import type { PlannerSettings } from '../../../generated/prisma/client';
import type { MealWithPortions, MealPortion } from './calculations/calculate-portions';
import type { CreateMealData, CreateMealPlanData, MealItem } from '../meal-plans.types';

/** What a generated week is built from. */
type BuildMealPlanInput = {
  userId: string;
  /** The week's Sunday at midnight UTC. */
  weekStartDate: Date;
  settings: PlannerSettings;
  mealsWithPortions: MealWithPortions[];
};

/**
 * The data to store for a generated week: the settings snapshot the plan was built for
 * (PRD FR-11) and its meals laid out over the 7 days.
 */
export function buildMealPlanData({
  userId,
  weekStartDate,
  settings,
  mealsWithPortions,
}: BuildMealPlanInput): CreateMealPlanData {
  const { goalType, targetKcal, proteinG, carbsG, fatG, weeklyBudget, mealsPerDay, includeSnack, dietType, varietyStyle } =
    settings;
  return {
    userId,
    weekStartDate,
    goalType,
    targetKcal,
    proteinG,
    carbsG,
    fatG,
    weeklyBudget,
    mealsPerDay,
    includeSnack,
    dietType,
    varietyStyle,
    plannedMeals: layOutWeek(mealsWithPortions),
  };
}

/**
 * Lays the meals out over the week: for each mealtime, day d gets that mealtime's meal number
 * d mod n (n = the mealtime's meals), so the meals rotate in the order the LLM wrote them.
 */
export function layOutWeek(mealsWithPortions: MealWithPortions[]): CreateMealData[] {
  const mealsByMealTime = groupByMealTime(mealsWithPortions);
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => dayIndex);
  return days.flatMap((dayIndex) =>
    [...mealsByMealTime.values()].map((mealsToRotate) =>
      toPlannedMeal(mealsToRotate[dayIndex % mealsToRotate.length], dayIndex),
    ),
  );
}

function groupByMealTime(mealsWithPortions: MealWithPortions[]): Map<MealWithPortions['mealTime'], MealWithPortions[]> {
  const mealsByMealTime = new Map<MealWithPortions['mealTime'], MealWithPortions[]>();
  for (const meal of mealsWithPortions) {
    mealsByMealTime.set(meal.mealTime, [...(mealsByMealTime.get(meal.mealTime) ?? []), meal]);
  }
  return mealsByMealTime;
}

function toPlannedMeal({ mealTime, name, items }: MealWithPortions, dayIndex: number): CreateMealData {
  return { dayIndex, mealTime, name, items: items.map(toItemSnapshot) };
}

/** Copies the catalog food into the item, so later catalog changes never alter the plan. */
export function toItemSnapshot({ food, quantity }: MealPortion): MealItem {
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
