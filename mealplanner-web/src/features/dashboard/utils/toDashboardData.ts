import type { MealPlanDayDto, MealPlanDto, PlannedMealDto, PlannedMealItemDto } from "@mealplanner/shared";
import { DIET_OPTIONS, VARIETY_OPTIONS } from "../../planner/shared/constants/optionLabels";
import { MEAL_TIME_DISPLAY } from "../constants/mealTimeDisplay";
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
        id: item.id,
        catalogFoodId: item.catalogFoodId,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        measuredPer: item.measuredPer,
        costInShekels: toShekels(item.cost),
    };
}

function toDashboardMeal(meal: PlannedMealDto): DashboardMeal {
    return {
        id: meal.id,
        mealTime: meal.mealTime,
        name: meal.name ?? MEAL_TIME_DISPLAY[meal.mealTime].label,
        isConsumed: meal.isConsumed,
        rating: meal.name ? meal.rating : null,
        items: meal.items.map(toDashboardMealItem),
        totals: meal.totals,
        costInShekels: toShekels(meal.cost),
    };
}

function toDashboardDay(day: MealPlanDayDto): DashboardDay {
    return {
        date: day.date,
        meals: day.meals.map(toDashboardMeal),
        totals: day.totals,
        costInShekels: toShekels(day.cost),
    };
}

export function toDashboardData(mealPlan: MealPlanDto): DashboardData {
    return {
        mealPlanId: mealPlan.id,
        weeklyBudgetInShekels: toShekels(mealPlan.weeklyBudget),
        weeklyCostInShekels: toShekels(mealPlan.weeklyCost),
        dailyTargets: mealPlan.targets,
        mealsPerDay: mealPlan.mealsPerDay,
        includeSnack: mealPlan.includeSnack,
        dietLabel: DIET_OPTIONS[mealPlan.dietType].label,
        varietyLabel: VARIETY_OPTIONS[mealPlan.varietyStyle].label,
        days: mealPlan.days.map(toDashboardDay),
    };
}
