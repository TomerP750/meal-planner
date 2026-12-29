import {
  DAYS_PER_WEEK,
  mealTimesForDay,
  type MealTime,
} from '@mealplanner/shared';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../../meal-plans.repository';
import type {
  CreateMealData,
  CreateMealPlanData,
  GenerationSettings,
  ResizedMeal,
  WeekPlanData,
} from '../../meal-plans.types';

/**
 * Lays the new meals out over the week, except where a meal was already eaten.
 * Copies the settings into the plan, so later settings changes never alter it (PRD FR-11).
 */
export function buildWeekPlanData(
  settings: GenerationSettings,
  resizedMeals: ResizedMeal[],
  eatenMeals: PlannedMealEntity[],
): WeekPlanData {
  const mealTimes = mealTimesForDay(
    settings.mealsPerDay,
    settings.includeSnack,
  );
  return {
    ...buildSettingsSnapshot(settings),
    plannedMeals: layOutWeek(resizedMeals, mealTimes, eatenMeals),
  };
}

/** The same plan for another week, with no meal eaten yet. */
export function buildPlanCopy(
  plan: MealPlanEntity,
  weekStartDate: string,
): CreateMealPlanData {
  return {
    ...buildSettingsSnapshot(plan),
    weekStartDate,
    // Without the ids, so the database gives the copy its own.
    plannedMeals: plan.plannedMeals.map(
      ({ dayIndex, mealTime, name, items }) => ({
        dayIndex,
        mealTime,
        name,
        items: items.map(({ id, plannedMealId, ...mealItem }) => mealItem),
      }),
    ),
  };
}

function buildSettingsSnapshot(
  settings: GenerationSettings,
): Omit<WeekPlanData, 'plannedMeals'> {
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
  };
}

/**
 * Spreads the meals over the 7 days, starting again from the first one when they run out.
 * Example with 2 breakfasts: Sunday oatmeal, Monday eggs, Tuesday oatmeal, Wednesday eggs...
 * If Sunday's lunch was eaten, no new Sunday lunch is added and the eaten one stays.
 */
function layOutWeek(
  resizedMeals: ResizedMeal[],
  mealTimes: MealTime[],
  eatenMeals: PlannedMealEntity[],
): CreateMealData[] {
  const weekMeals: CreateMealData[] = [];

  for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
    for (const mealTime of mealTimes) {
      const isAlreadyEaten = eatenMeals.some(
        (meal) => meal.dayIndex === dayIndex && meal.mealTime === mealTime,
      );
      if (isAlreadyEaten) continue;

      const mealOptions = resizedMeals.filter(
        (meal) => meal.mealTime === mealTime,
      );
      const optionIndex = dayIndex % mealOptions.length;
      weekMeals.push({ ...mealOptions[optionIndex], dayIndex });
    }
  }
  return weekMeals;
}
