import { DAYS_PER_WEEK } from '@mealplanner/shared';
import type { PlannerSettings } from '../../../generated/prisma/client';
import type { CreateMealPlanData, CreatePlannedMealData, CreatePlannedMealItemData } from '../dto/meal-plans.dto';
import type { MealWithPortions, MealPortion } from './calculate-portions';

type PlanSettings = Pick<
  PlannerSettings,
  | 'goalType'
  | 'targetKcal'
  | 'proteinG'
  | 'carbsG'
  | 'fatG'
  | 'weeklyBudget'
  | 'mealsPerDay'
  | 'includeSnack'
  | 'dietType'
  | 'varietyStyle'
>;

/** What a generated week is built from. */
export type BuildMealPlanInput = {
  userId: string;
  /** The week's Sunday at midnight UTC. */
  weekStartDate: Date;
  settings: PlanSettings;
  mealsWithPortions: MealWithPortions[];
};

export type BuildMealPlanData = (input: BuildMealPlanInput) => CreateMealPlanData;

/**
 * The data to store for a generated week: the settings snapshot the plan was built for
 * (PRD FR-11) and its meals laid out over the 7 days.
 */
export const buildMealPlanData: BuildMealPlanData = ({ userId, weekStartDate, settings, mealsWithPortions }) => {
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
};

/**
 * Lays the meals out over the week: for each slot, day d gets that slot's meal number
 * d mod n (n = the slot's meals), so the meals rotate in the order the LLM wrote them.
 */
export function layOutWeek(mealsWithPortions: MealWithPortions[]): CreatePlannedMealData[] {
  const mealsBySlot = groupBySlot(mealsWithPortions);
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => dayIndex);
  return days.flatMap((dayIndex) =>
    [...mealsBySlot.values()].map((slotMeals) => toPlannedMeal(slotMeals[dayIndex % slotMeals.length], dayIndex)),
  );
}

function groupBySlot(mealsWithPortions: MealWithPortions[]): Map<MealWithPortions['slot'], MealWithPortions[]> {
  const mealsBySlot = new Map<MealWithPortions['slot'], MealWithPortions[]>();
  for (const meal of mealsWithPortions) {
    mealsBySlot.set(meal.slot, [...(mealsBySlot.get(meal.slot) ?? []), meal]);
  }
  return mealsBySlot;
}

function toPlannedMeal({ slot, name, items }: MealWithPortions, dayIndex: number): CreatePlannedMealData {
  return { dayIndex, slot, name, items: items.map(toItemSnapshot) };
}

/** Copies the catalog food into the item, so later catalog changes never alter the plan. */
export function toItemSnapshot({ food, quantity }: MealPortion): CreatePlannedMealItemData {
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
