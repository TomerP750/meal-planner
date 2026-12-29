import { addDaysToIsoDate } from '@mealplanner/shared';
import type { PlannedMealItem } from '../../../generated/prisma/client';
import type { RatingsByMealName } from '../meal-feedback/meal-feedback.service';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import {
  DAYS_PER_WEEK,
  type MealPlanDayDto,
  type MealPlanDto,
  type PlannedMealDto,
  type PlannedMealItemDto,
} from '../meal-plans.schemas';
import { calculateMealItemCost, calculateMealsCost } from './calculate-cost';
import {
  calculateMealItemNutritionValues,
  sumNutritionValues,
} from './calculate-nutrition';

/** The whole plan, grouped into its 7 days, with totals and costs calculated from the item snapshots. */
export function toMealPlanDto(
  plan: MealPlanEntity,
  ratings: RatingsByMealName,
): MealPlanDto {
  const days: MealPlanDayDto[] = [];
  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    const date = addDaysToIsoDate(plan.weekStartDate, dayIndex);
    const meals = plan.plannedMeals.filter(
      (meal) => meal.dayIndex === dayIndex,
    );
    days.push(toMealPlanDayDto({ dayIndex, date, meals, ratings }));
  }
  return {
    id: plan.id,
    weekStartDate: plan.weekStartDate,
    savedAt: plan.savedAt?.toISOString() ?? null,
    goalType: plan.goalType,
    weeklyBudget: plan.weeklyBudget.toString(),
    targets: {
      kcal: plan.targetKcal,
      proteinG: plan.proteinG,
      carbsG: plan.carbsG,
      fatG: plan.fatG,
    },
    mealsPerDay: plan.mealsPerDay,
    includeSnack: plan.includeSnack,
    dietType: plan.dietType,
    varietyStyle: plan.varietyStyle,
    days,
    weeklyTotals: sumNutritionValues(days.map((day) => day.totals)),
    weeklyCost: calculateMealsCost(plan.plannedMeals).toString(),
  };
}

function toMealPlanDayDto({
  dayIndex,
  date,
  meals,
  ratings,
}: {
  dayIndex: number;
  date: string;
  meals: PlannedMealEntity[];
  ratings: RatingsByMealName;
}): MealPlanDayDto {
  const mealDtos = meals.map((meal) => toPlannedMealDto(meal, ratings));
  return {
    dayIndex,
    date,
    meals: mealDtos,
    totals: sumNutritionValues(mealDtos.map((meal) => meal.totals)),
    cost: calculateMealsCost(meals).toString(),
  };
}

function toPlannedMealDto(
  meal: PlannedMealEntity,
  ratings: RatingsByMealName,
): PlannedMealDto {
  const items = meal.items.map(toPlannedMealItemDto);
  return {
    id: meal.id,
    mealTime: meal.mealTime,
    name: meal.name,
    isConsumed: meal.isConsumed,
    rating: ratings.get(meal.name) ?? 'NEUTRAL',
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
