import { MEAL_SLOTS } from "@mealplanner/shared";
import type { DashboardMeal } from "../types/dashboard";

/**
 * The current meal is the first one of the day, in slot order, not yet marked eaten.
 * The plan stores no meal times, so the eaten checkbox is what moves it along.
 */
export function findCurrentMeal(meals: DashboardMeal[]): DashboardMeal | undefined {
    return meals
        .filter((meal) => !meal.isConsumed)
        .sort((first, second) => MEAL_SLOTS.indexOf(first.slot) - MEAL_SLOTS.indexOf(second.slot))[0];
}
