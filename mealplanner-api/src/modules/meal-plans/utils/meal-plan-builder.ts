import {
  DAYS_PER_WEEK,
  mealTimesForDay,
  type MealTime,
} from '@mealplanner/shared';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import type {
  CreateMealData,
  CreateMealPlanData,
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
    ...buildSettingsSnapshot(settings),
    plannedMeals: layOutWeek(
      sizedMeals,
      mealTimesForDay(settings.mealsPerDay, settings.includeSnack),
    ),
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
    plannedMeals: plan.plannedMeals.map(copyMeal),
  };
}

// Without the ids, so the database gives the copy its own.
function copyMeal({
  dayIndex,
  mealTime,
  name,
  items,
}: PlannedMealEntity): CreateMealData {
  return {
    dayIndex,
    mealTime,
    name,
    items: items.map(({ id, plannedMealId, ...mealItem }) => mealItem),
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
