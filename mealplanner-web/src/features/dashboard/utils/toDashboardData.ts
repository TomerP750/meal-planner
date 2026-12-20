import type { MealPlanDayDto, MealPlanDto, PlannedMealDto, PlannedMealItemDto } from "@mealplanner/shared";
import { VARIETY_OPTIONS } from "../../planner/shared/constants/optionLabels";
import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import type { DashboardData, DashboardDay, DashboardMeal, DashboardMealItem } from "../types/dashboard";

/**
 * Money arrives as a decimal string so the server keeps full precision.
 * The dashboard only displays it, so a number is precise enough here.
 */
function toShekels(decimalAmount: string): number {
    return Number(decimalAmount);
}

function toDashboardMealItem(item: PlannedMealItemDto): DashboardMealItem {
    return {
        name: item.name,
        quantity: item.quantity,
        measuredPer: item.measuredPer,
        costInShekels: toShekels(item.cost),
    };
}

function toDashboardMeal(meal: PlannedMealDto): DashboardMeal {
    return {
        id: meal.id,
        slot: meal.slot,
        // A meal the planner left unnamed is shown by its slot, such as "Lunch".
        name: meal.name ?? MEAL_SLOT_DISPLAY[meal.slot].label,
        isConsumed: meal.isConsumed,
        items: meal.items.map(toDashboardMealItem),
        totals: meal.totals,
        costInShekels: toShekels(meal.cost),
    };
}

function toDashboardDay(day: MealPlanDayDto): DashboardDay {
    return { date: day.date, totals: day.totals, costInShekels: toShekels(day.cost) };
}

/**
 * Maps a week's plan from the API to what the dashboard shows.
 * @param todayIsoDate today in the user's time zone (YYYY-MM-DD). Its meals fill
 * todayMeals, which stays empty when today is not in the plan's week.
 */
export function toDashboardData(mealPlan: MealPlanDto, todayIsoDate: string): DashboardData {
    const today = mealPlan.days.find((day) => day.date === todayIsoDate);
    return {
        mealPlanId: mealPlan.id,
        weeklyBudgetInShekels: toShekels(mealPlan.weeklyBudget),
        weeklyCostInShekels: toShekels(mealPlan.weeklyCost),
        dailyTargets: mealPlan.targets,
        mealsPerDay: mealPlan.mealsPerDay,
        includeSnack: mealPlan.includeSnack,
        varietyLabel: VARIETY_OPTIONS[mealPlan.varietyStyle].label,
        todayMeals: today?.meals.map(toDashboardMeal) ?? [],
        days: mealPlan.days.map(toDashboardDay),
    };
}
