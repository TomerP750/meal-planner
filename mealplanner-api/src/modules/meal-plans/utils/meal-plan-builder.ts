import {
  DAYS_PER_WEEK,
  mealTimesForDay,
  type MealTime,
} from '@mealplanner/shared';
import type { PlannedMealEntity } from '../meal-plans.repository';
import type {
  CreateMealData,
  GenerationSettings,
  SizedMeal,
  WeekPlanData,
} from '../meal-plans.types';

/** Copies the settings into the plan, so later settings changes never alter it (PRD FR-11). */
export function buildMealPlanData(
  settings: GenerationSettings,
  sizedMeals: SizedMeal[],
): WeekPlanData {
  return {
    userId: settings.userId,
    goalType: settings.goalType,
    targetKcal: settings.targetKcal,
    proteinG: settings.proteinG,
    carbsG: settings.carbsG,
    fatG: settings.fatG,
    weeklyBudget: settings.weeklyBudget,
    mealsPerDay: settings.mealsPerDay,
    includeSnack: settings.includeSnack,
    dietType: settings.dietType,
    varietyStyle: settings.varietyStyle,
    plannedMeals: layOutWeek(
      sizedMeals,
      mealTimesForDay(settings.mealsPerDay, settings.includeSnack),
    ),
  };
}

/** Example: Sunday's lunch was eaten, so the new Sunday lunch is dropped and the eaten one stays. */
export function skipAlreadyEatenMealTimes(
  newMeals: CreateMealData[],
  eatenMeals: PlannedMealEntity[],
): CreateMealData[] {
  return newMeals.filter(
    (newMeal) =>
      !eatenMeals.some((eatenMeal) => isSameDayAndMealTime(newMeal, eatenMeal)),
  );
}

function isSameDayAndMealTime(
  newMeal: CreateMealData,
  eatenMeal: PlannedMealEntity,
): boolean {
  return (
    newMeal.dayIndex === eatenMeal.dayIndex &&
    newMeal.mealTime === eatenMeal.mealTime
  );
}

/**
 * Spreads the meals over the 7 days, starting again from the first one when they run out.
 * Example with 2 breakfasts: Sunday oatmeal, Monday eggs, Tuesday oatmeal, Wednesday eggs...
 */
function layOutWeek(
  sizedMeals: SizedMeal[],
  mealTimes: MealTime[],
): CreateMealData[] {
  const weekMeals: CreateMealData[] = [];

  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    for (const mealTime of mealTimes) {
      const mealOptions = sizedMeals.filter(
        (meal) => meal.mealTime === mealTime,
      );
      const optionIndex = dayIndex % mealOptions.length;
      weekMeals.push({ ...mealOptions[optionIndex], dayIndex });
    }
  }
  return weekMeals;
}
