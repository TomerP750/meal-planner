import type { MealPlan, MealRating, PlannedMealItem } from '../../../generated/prisma/client';
import type { MealPlanRow, MealRow } from '../meal-plans.repository';
import {
  DAYS_PER_WEEK,
  type MealPlanDayDto,
  type MealPlanDto,
  type MealPlanSummaryDto,
  type PlannedMealItemDto,
  type PlannedMealDto,
} from '../meal-plans.schemas';
import { calculateItemCost, calculateItemNutrition, sumCosts, sumNutrition } from '../calculations/calculate-totals';
import { calculateWeeklyCost } from '../calculations/calculate-weekly-totals';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type RatingsByMealName = Map<string, MealRating>;

/** YYYY-MM-DD of a date-only column (stored at midnight UTC). */
function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function toMealPlanSummaryDto(plan: MealPlan): MealPlanSummaryDto {
  return {
    id: plan.id,
    weekStartDate: toIsoDate(plan.weekStartDate),
    savedAt: plan.savedAt?.toISOString() ?? null,
    goalType: plan.goalType,
    weeklyBudget: plan.weeklyBudget.toString(),
  };
}

/** The whole plan, grouped into its 7 days, with totals and costs calculated from the item snapshots. */
export function toMealPlanDto(plan: MealPlanRow, ratings: RatingsByMealName): MealPlanDto {
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) =>
    toMealPlanDayDto(
      plan.weekStartDate,
      dayIndex,
      plan.plannedMeals.filter((meal) => meal.dayIndex === dayIndex),
      ratings,
    ),
  );
  return {
    ...toMealPlanSummaryDto(plan),
    targets: { kcal: plan.targetKcal, proteinG: plan.proteinG, carbsG: plan.carbsG, fatG: plan.fatG },
    mealsPerDay: plan.mealsPerDay,
    includeSnack: plan.includeSnack,
    dietType: plan.dietType,
    varietyStyle: plan.varietyStyle,
    days,
    weeklyTotals: sumNutrition(days.map((day) => day.totals)),
    weeklyCost: calculateWeeklyCost(plan.plannedMeals).toString(),
  };
}

function toMealPlanDayDto(
  weekStartDate: Date,
  dayIndex: number,
  meals: MealRow[],
  ratings: RatingsByMealName,
): MealPlanDayDto {
  const mealDtos = meals.map((meal) => toPlannedMealDto(meal, ratings));
  return {
    dayIndex,
    date: toIsoDate(new Date(weekStartDate.getTime() + dayIndex * MILLISECONDS_PER_DAY)),
    meals: mealDtos,
    totals: sumNutrition(mealDtos.map((meal) => meal.totals)),
    cost: sumCosts(meals.flatMap((meal) => meal.items.map(calculateItemCost))).toString(),
  };
}

function toPlannedMealDto(meal: MealRow, ratings: RatingsByMealName): PlannedMealDto {
  const items = meal.items.map(toPlannedMealItemDto);
  return {
    id: meal.id,
    slot: meal.slot,
    name: meal.name,
    isConsumed: meal.isConsumed,
    rating: (meal.name && ratings.get(meal.name)) || 'NEUTRAL',
    items,
    totals: sumNutrition(items.map((item) => item.totals)),
    cost: sumCosts(meal.items.map(calculateItemCost)).toString(),
  };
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
    totals: calculateItemNutrition(item),
    cost: calculateItemCost(item).toString(),
  };
}
