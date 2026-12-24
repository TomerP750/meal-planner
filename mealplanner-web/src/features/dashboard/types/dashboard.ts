import type { FoodCategory, MealRating, MealSlot, NutritionBasis, NutritionTotals } from "@mealplanner/shared";

export type NutritionKey = keyof NutritionTotals;

export type DashboardMealItem = {
    id: string;
    /** Null when the food was deleted from the catalog, so it can't be avoided. */
    catalogFoodId: string | null;
    name: string;
    category: FoodCategory;
    /** Grams for PER_100G foods, whole units for PER_UNIT foods. */
    quantity: number;
    measuredPer: NutritionBasis;
    costInShekels: number;
};

export type DashboardMeal = {
    id: string;
    slot: MealSlot;
    name: string;
    isConsumed: boolean;
    /** Null for a meal without a name, which can't be rated. */
    rating: MealRating | null;
    items: DashboardMealItem[];
    totals: NutritionTotals;
    costInShekels: number;
};

export type DashboardDay = {
    date: string;
    meals: DashboardMeal[];
    totals: NutritionTotals;
    costInShekels: number;
};

export type DashboardData = {
    mealPlanId: string;
    weeklyBudgetInShekels: number;
    weeklyCostInShekels: number;
    dailyTargets: NutritionTotals;
    mealsPerDay: number;
    includeSnack: boolean;
    dietLabel: string;
    varietyLabel: string;
    days: DashboardDay[];
};
