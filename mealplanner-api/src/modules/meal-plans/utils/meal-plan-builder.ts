import { DAYS_PER_WEEK } from '@mealplanner/shared';
import type { CatalogFood, PlannerSettings } from '../../../generated/prisma/client';
import type { CreateMealData, CreateMealPlanData, MealItem, SizedMeal } from '../meal-plans.types';

/** What a generated week is built from. */
type BuildMealPlanInput = {
  userId: string;
  /** The week's Sunday at midnight UTC. */
  weekStartDate: Date;
  settings: PlannerSettings;
  sizedMeals: SizedMeal[];
};

/**
 * The data to store for a generated week: the settings snapshot the plan was built for
 * (PRD FR-11) and its meals laid out over the 7 days.
 */
export function buildMealPlanData({
  userId,
  weekStartDate,
  settings,
  sizedMeals,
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
    plannedMeals: layOutWeek(sizedMeals),
  };
}

/**
 * Lays the meals out over the week: for each mealtime, day d gets that mealtime's meal number
 * d mod n (n = the mealtime's meals), so the meals rotate in the order the LLM wrote them.
 */
export function layOutWeek(sizedMeals: SizedMeal[]): CreateMealData[] {
  const mealsByMealTime = groupByMealTime(sizedMeals);
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => dayIndex);
  return days.flatMap((dayIndex) =>
    [...mealsByMealTime.values()].map((mealsToRotate) =>
      toPlannedMeal(mealsToRotate[dayIndex % mealsToRotate.length], dayIndex),
    ),
  );
}

function groupByMealTime(sizedMeals: SizedMeal[]): Map<SizedMeal['mealTime'], SizedMeal[]> {
  const mealsByMealTime = new Map<SizedMeal['mealTime'], SizedMeal[]>();
  for (const meal of sizedMeals) {
    mealsByMealTime.set(meal.mealTime, [...(mealsByMealTime.get(meal.mealTime) ?? []), meal]);
  }
  return mealsByMealTime;
}

function toPlannedMeal({ mealTime, name, items }: SizedMeal, dayIndex: number): CreateMealData {
  return { dayIndex, mealTime, name, items };
}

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
