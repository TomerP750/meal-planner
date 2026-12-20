import type { DashboardMeal, DashboardMealItem } from "../types/dashboard";
import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import { formatWholeNumber } from "./formatters";

/** "250 g" for foods measured in grams, "× 3" for foods counted in units. */
export function formatItemAmount(item: DashboardMealItem): string {
    if (item.measuredPer === "PER_100G") {
        return `${formatWholeNumber(item.quantity)} g`;
    }
    return `× ${formatWholeNumber(item.quantity)}`;
}

function formatItemAmountForCopy(item: DashboardMealItem): string {
    if (item.measuredPer === "PER_100G") {
        return `${formatWholeNumber(item.quantity)} g`;
    }
    const unitWord = item.quantity === 1 ? "unit" : "units";
    return `${formatWholeNumber(item.quantity)} ${unitWord}`;
}

/**
 * The meal as plain text for pasting into a food-logging app:
 * a "Lunch: <name>" line, then one "- <food>, <amount>" line per item.
 */
export function buildMealCopyText(meal: DashboardMeal): string {
    const headerLine = `${MEAL_SLOT_DISPLAY[meal.slot].label}: ${meal.name}`;
    const itemLines = meal.items.map((item) => `- ${item.name}, ${formatItemAmountForCopy(item)}`);
    return [headerLine, ...itemLines].join("\n");
}

/** All of the day's meals as plain text, in the same format as buildMealCopyText, separated by a blank line. */
export function buildDayCopyText(meals: DashboardMeal[]): string {
    return meals.map(buildMealCopyText).join("\n\n");
}
