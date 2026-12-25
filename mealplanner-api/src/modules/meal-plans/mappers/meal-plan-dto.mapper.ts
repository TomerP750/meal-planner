import { addDaysToIsoDate, utcDateToIsoDate } from '@mealplanner/shared';
import type { MealPlan, MealRating, PlannedMealItem } from '../../../generated/prisma/client';
import type { MealPlanEntity, PlannedMealEntity } from '../meal-plans.repository';
import {
  DAYS_PER_WEEK,
  type MealPlanDayDto,
  type MealPlanDto,
  type MealPlanSummaryDto,
  type PlannedMealItemDto,
  type PlannedMealDto,
} from '../meal-plans.schemas';
import {
  calculateMealItemCost,
  calculateMealItemNutritionValues,
  calculateMealsCost,
  sumNutritionValues,
} from '../utils/calculations/calculate-totals';

export type RatingsByMealName = Map<string, MealRating>;

export function toMealPlanSummaryDto(plan: MealPlan): MealPlanSummaryDto {
  return {
    id: plan.id,
    weekStartDate: utcDateToIsoDate(plan.weekStartDate),
    savedAt: plan.savedAt?.toISOString() ?? null,
    goalType: plan.goalType,
    weeklyBudget: plan.weeklyBudget.toString(),
  };
}

/** The whole plan, grouped into its 7 days, with totals and costs calculated from the item snapshots. */
export function toMealPlanDto(plan: MealPlanEntity, ratings: RatingsByMealName): MealPlanDto {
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
    weeklyTotals: sumNutritionValues(days.map((day) => day.totals)),
    weeklyCost: calculateMealsCost(plan.plannedMeals).toString(),
  };
}

function toMealPlanDayDto(
  weekStartDate: Date,
  dayIndex: number,
  meals: PlannedMealEntity[],
  ratings: RatingsByMealName,
): MealPlanDayDto {
  const mealDtos = meals.map((meal) => toPlannedMealDto(meal, ratings));
  return {
    dayIndex,
    date: addDaysToIsoDate(utcDateToIsoDate(weekStartDate), dayIndex),
    meals: mealDtos,
    totals: sumNutritionValues(mealDtos.map((meal) => meal.totals)),
    cost: calculateMealsCost(meals).toString(),
  };
}

function toPlannedMealDto(meal: PlannedMealEntity, ratings: RatingsByMealName): PlannedMealDto {
  const items = meal.items.map(toPlannedMealItemDto);
  return {
    id: meal.id,
    mealTime: meal.mealTime,
    name: meal.name,
    isConsumed: meal.isConsumed,
    rating: (meal.name && ratings.get(meal.name)) || 'NEUTRAL',
    items,
    totals: sumNutritionValues(items.map((item) => item.totals)),
    cost: calculateMealsCost([meal]).toString(),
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
    totals: calculateMealItemNutritionValues(item),
    cost: calculateMealItemCost(item).toString(),
  };
}
