import { MEAL_TIMES } from "@mealplanner/shared";
import type { DashboardMeal } from "../types/dashboard";

/**
 * The current meal is the first one of the day, in mealtime order, not yet marked eaten.
 * The plan stores no clock times, so the eaten checkbox is what moves it along.
 */
export function findCurrentMeal(meals: DashboardMeal[]): DashboardMeal | undefined {
    return meals
        .filter((meal) => !meal.isConsumed)
        .sort((first, second) => MEAL_TIMES.indexOf(first.mealTime) - MEAL_TIMES.indexOf(second.mealTime))[0];
}
