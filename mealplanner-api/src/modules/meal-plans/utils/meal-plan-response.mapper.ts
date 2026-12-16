import type { MealPlan } from '../../../generated/prisma/client';
import type { MealPlanWithMeals, PlannedMealItemRecord, PlannedMealWithItems } from '../dto/meal-plans.dto';
import {
  DAYS_PER_WEEK,
  type MealPlanDayResponse,
  type MealPlanResponse,
  type MealPlanSummaryResponse,
  type PlannedMealItemResponse,
  type PlannedMealResponse,
} from '../meal-plans.schemas';
import { calculateItemCost, calculateItemNutrition, sumCosts, sumNutrition } from './meal-plan-totals.helpers';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD of a date-only column (stored at midnight UTC). */
function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function toMealPlanSummaryResponse(plan: MealPlan): MealPlanSummaryResponse {
  return {
    id: plan.id,
    weekStartDate: toIsoDate(plan.weekStartDate),
    status: plan.status,
    savedAt: plan.savedAt?.toISOString() ?? null,
    goalType: plan.goalType,
    weeklyBudget: plan.weeklyBudget.toString(),
  };
}

/** The whole plan, grouped into its 7 days, with totals and costs calculated from the item snapshots. */
export function toMealPlanResponse(plan: MealPlanWithMeals): MealPlanResponse {
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) =>
    toMealPlanDayResponse(
      plan.weekStartDate,
      dayIndex,
      plan.plannedMeals.filter((meal) => meal.dayIndex === dayIndex),
    ),
  );
  return {
    ...toMealPlanSummaryResponse(plan),
    targets: { kcal: plan.targetKcal, proteinG: plan.proteinG, carbsG: plan.carbsG, fatG: plan.fatG },
    mealsPerDay: plan.mealsPerDay,
    includeSnack: plan.includeSnack,
    dietType: plan.dietType,
    varietyStyle: plan.varietyStyle,
    days,
    weeklyTotals: sumNutrition(days.map((day) => day.totals)),
    weeklyCost: sumCosts(plan.plannedMeals.flatMap((meal) => meal.items.map(calculateItemCost))).toString(),
  };
}

function toMealPlanDayResponse(
  weekStartDate: Date,
  dayIndex: number,
  meals: PlannedMealWithItems[],
): MealPlanDayResponse {
  const mealResponses = meals.map(toPlannedMealResponse);
  return {
    dayIndex,
    date: toIsoDate(new Date(weekStartDate.getTime() + dayIndex * MILLISECONDS_PER_DAY)),
    meals: mealResponses,
    totals: sumNutrition(mealResponses.map((meal) => meal.totals)),
    cost: sumCosts(meals.flatMap((meal) => meal.items.map(calculateItemCost))).toString(),
  };
}

function toPlannedMealResponse(meal: PlannedMealWithItems): PlannedMealResponse {
  const items = meal.items.map(toPlannedMealItemResponse);
  return {
    id: meal.id,
    slot: meal.slot,
    name: meal.name,
    preparationSteps: meal.preparationSteps,
    isConsumed: meal.isConsumed,
    items,
    totals: sumNutrition(items.map((item) => item.totals)),
    cost: sumCosts(meal.items.map(calculateItemCost)).toString(),
  };
}

function toPlannedMealItemResponse(item: PlannedMealItemRecord): PlannedMealItemResponse {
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
    totals: calculateItemNutrition(item),
    cost: calculateItemCost(item).toString(),
  };
}
