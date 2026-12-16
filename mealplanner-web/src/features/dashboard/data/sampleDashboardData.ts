import type { DashboardData, DashboardDay } from "../types/dashboard";
import { toIsoDate } from "../utils/formatters";

// Static sample plan for the dashboard UI until it reads the real plan from the API.

const DAYS_PER_WEEK = 7;

const DAILY_TOTALS_BY_DAY = [
    { kcal: 2590, proteinG: 178, carbsG: 238, fatG: 96, costInShekels: 57 },
    { kcal: 2610, proteinG: 181, carbsG: 241, fatG: 97, costInShekels: 61 },
    { kcal: 2580, proteinG: 176, carbsG: 236, fatG: 98, costInShekels: 55 },
    { kcal: 2610, proteinG: 180, carbsG: 240, fatG: 97, costInShekels: 58 },
    { kcal: 2600, proteinG: 182, carbsG: 239, fatG: 96, costInShekels: 60 },
    { kcal: 2620, proteinG: 179, carbsG: 244, fatG: 97, costInShekels: 62 },
    { kcal: 2570, proteinG: 177, carbsG: 235, fatG: 95, costInShekels: 59 },
];

/**
 * The sample days of a week relative to today's week: 0 is this week, -1 last week, 1 next week.
 * Every week repeats the same sample totals.
 */
export function createSampleWeekDays(weekOffset: number, today: Date = new Date()): DashboardDay[] {
    const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + weekOffset * DAYS_PER_WEEK);

    return Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => {
        const { costInShekels, ...totals } = DAILY_TOTALS_BY_DAY[dayIndex];
        const date = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + dayIndex);
        return { date: toIsoDate(date), totals, costInShekels, isWithinTargets: true };
    });
}

export function createSampleDashboardData(today: Date = new Date()): DashboardData {
    return {
        weeklyBudgetInShekels: 500,
        weeklyCostInShekels: 412,
        dailyTargets: { kcal: 2600, proteinG: 180, carbsG: 240, fatG: 97 },
        mealsPerDay: 4,
        varietyLabel: "Meal-prep friendly",
        todayIndex: today.getDay(),
        days: createSampleWeekDays(0, today),
        todayMeals: [
            {
                id: "sample-breakfast",
                slot: "BREAKFAST",
                name: "Banana oat yogurt bowl",
                preparationSteps: [
                    "Spoon the Greek yogurt into a bowl.",
                    "Stir in the oats and let them soften for 5 minutes.",
                    "Slice the banana over the top.",
                ],
                isConsumed: true,
                items: [
                    { name: "Greek yogurt", quantity: 250, measuredPer: "PER_100G" },
                    { name: "Oats", quantity: 60, measuredPer: "PER_100G" },
                    { name: "Banana", quantity: 1, measuredPer: "PER_UNIT" },
                ],
                totals: { kcal: 620, proteinG: 42, carbsG: 80, fatG: 14 },
                costInShekels: 9,
            },
            {
                id: "sample-lunch",
                slot: "LUNCH",
                name: "Grilled chicken and rice",
                preparationSteps: [
                    "Rinse the rice and simmer it covered for 15 minutes.",
                    "Season the chicken breast with salt, pepper and paprika.",
                    "Grill the chicken 6–7 minutes per side, until cooked through.",
                    "Slice the chicken and serve it over the rice.",
                ],
                isConsumed: false,
                items: [
                    { name: "Chicken breast", quantity: 200, measuredPer: "PER_100G" },
                    { name: "Rice", quantity: 150, measuredPer: "PER_100G" },
                ],
                totals: { kcal: 800, proteinG: 58, carbsG: 70, fatG: 28 },
                costInShekels: 18,
            },
            {
                id: "sample-snack",
                slot: "SNACK",
                name: "Cottage cheese toast",
                preparationSteps: ["Toast the bread slices.", "Spread the cottage cheese on top and add black pepper."],
                isConsumed: false,
                items: [
                    { name: "Cottage cheese", quantity: 200, measuredPer: "PER_100G" },
                    { name: "Bread", quantity: 2, measuredPer: "PER_UNIT" },
                ],
                totals: { kcal: 450, proteinG: 38, carbsG: 40, fatG: 15 },
                costInShekels: 11,
            },
            {
                id: "sample-dinner",
                slot: "DINNER",
                name: "Cheesy eggs with quinoa",
                preparationSteps: [
                    "Simmer the quinoa for 12 minutes, then drain.",
                    "Scramble the eggs over medium heat.",
                    "Fold in the grated cheese and serve beside the quinoa.",
                ],
                isConsumed: false,
                items: [
                    { name: "Eggs", quantity: 3, measuredPer: "PER_UNIT" },
                    { name: "Quinoa", quantity: 120, measuredPer: "PER_100G" },
                    { name: "Cheese", quantity: 30, measuredPer: "PER_100G" },
                ],
                totals: { kcal: 740, proteinG: 42, carbsG: 50, fatG: 40 },
                costInShekels: 20,
            },
        ],
    };
}
