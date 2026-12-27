import { addDaysToIsoDate } from '@mealplanner/shared';
import type { RatingsByMealName } from '../meal-feedback/meal-feedback.service';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import {
  DAYS_PER_WEEK,
  type MealPlanDayDto,
  type MealPlanDto,
} from '../meal-plans.schemas';
import { toPlannedMealDto } from '../planned-meals/planned-meal-dto.mapper';
import {
  calculateMealsCost,
  sumNutritionValues,
} from '../utils/calculations/calculate-totals';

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
