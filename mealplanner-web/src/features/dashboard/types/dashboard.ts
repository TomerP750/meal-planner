import type { MealSlot, NutritionBasis, NutritionTotals } from "@mealplanner/shared";

/** Calories or one of the three macros: a key of NutritionTotals. */
export type NutritionKey = keyof NutritionTotals;

export type DashboardMealItem = {
    name: string;
    /** Grams for PER_100G foods, whole units for PER_UNIT foods. */
    quantity: number;
    measuredPer: NutritionBasis;
    /** What this amount of the food costs, worked out by the server. */
    costInShekels: number;
};

export type DashboardMeal = {
    id: string;
    slot: MealSlot;
    name: string;
    /** The "eaten" checkbox. An eaten meal can't be swapped. */
    isConsumed: boolean;
    items: DashboardMealItem[];
    totals: NutritionTotals;
    costInShekels: number;
};

export type DashboardDay = {
    /** ISO date, YYYY-MM-DD. */
    date: string;
    totals: NutritionTotals;
    costInShekels: number;
};

/** Which way the week strip last moved. */
export type WeekSlideDirection = "previous" | "next";

/** Everything the dashboard shows about the shown week's plan. */
export type DashboardData = {
    /** Needed by actions on the plan's meals, such as the eaten toggle. */
    mealPlanId: string;
    weeklyBudgetInShekels: number;
    weeklyCostInShekels: number;
    dailyTargets: NutritionTotals;
    mealsPerDay: number;
    /** A snack on top of mealsPerDay. */
    includeSnack: boolean;
    varietyLabel: string;
    todayMeals: DashboardMeal[];
    days: DashboardDay[];
};
