import type { MealSlot, NutritionBasis, NutritionTotals } from "@mealplanner/shared";

/** Calories or one of the three macros: a key of NutritionTotals. */
export type NutritionKey = keyof NutritionTotals;

export type DashboardMealItem = {
    name: string;
    /** Grams for PER_100G foods, whole units for PER_UNIT foods. */
    quantity: number;
    measuredPer: NutritionBasis;
};

export type DashboardMeal = {
    id: string;
    slot: MealSlot;
    name: string;
    /** How to make the meal, in order. Written with the plan, not on the dashboard. */
    preparationSteps: string[];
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
    isWithinTargets: boolean;
};

/** Which way the week strip last moved. */
export type WeekSlideDirection = "previous" | "next";

/** Everything the dashboard shows about the current week's plan. */
export type DashboardData = {
    weeklyBudgetInShekels: number;
    weeklyCostInShekels: number;
    dailyTargets: NutritionTotals;
    mealsPerDay: number;
    varietyLabel: string;
    /** 0 = Sunday … 6 = Saturday; index into days. */
    todayIndex: number;
    todayMeals: DashboardMeal[];
    days: DashboardDay[];
};
