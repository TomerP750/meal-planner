import { addDaysToIsoDate, utcDateToIsoDate } from '@mealplanner/shared';
import type { RatingsByMealName } from '../meal-feedback/meal-feedback.service';
import type { MealPlanEntity } from '../meal-plans.repository';
import { DAYS_PER_WEEK, type MealPlanDayDto, type MealPlanDto } from '../meal-plans.schemas';
import { calculateMealsCost, sumNutritionValues } from '../utils/calculations/calculate-totals';
import { toPlannedMealDto } from './planned-meal-dto.mapper';

/** The whole plan, grouped into its 7 days, with totals and costs calculated from the item snapshots. */
export function toMealPlanDto(plan: MealPlanEntity, ratings: RatingsByMealName): MealPlanDto {
  const days: MealPlanDayDto[] = [];
  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    days.push(toMealPlanDayDto(plan, dayIndex, ratings));
  }
  return {
    id: plan.id,
    weekStartDate: utcDateToIsoDate(plan.weekStartDate),
    savedAt: plan.savedAt?.toISOString() ?? null,
    goalType: plan.goalType,
    weeklyBudget: plan.weeklyBudget.toString(),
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

function toMealPlanDayDto(plan: MealPlanEntity, dayIndex: number, ratings: RatingsByMealName): MealPlanDayDto {
  const mealsOfTheDay = plan.plannedMeals.filter((meal) => meal.dayIndex === dayIndex);
  const mealDtos = mealsOfTheDay.map((meal) => toPlannedMealDto(meal, ratings));
  return {
    dayIndex,
    date: addDaysToIsoDate(utcDateToIsoDate(plan.weekStartDate), dayIndex),
    meals: mealDtos,
    totals: sumNutritionValues(mealDtos.map((meal) => meal.totals)),
    cost: calculateMealsCost(mealsOfTheDay).toString(),
  };
}
