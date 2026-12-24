// TanStack Query keys for the planner's server data, shared by every page that reads or changes it.
export const PLANNER_SETTINGS_QUERY_KEY = ["planner-settings"];
export const BODY_MEASUREMENTS_QUERY_KEY = ["body-measurements"];
/** The whole food catalog, every diet: pages filter it themselves, so changing the diet needs no new request. */
export const CATALOG_FOODS_QUERY_KEY = ["catalog-foods"];
/** Prefix for one week's plan; the full key adds the week's Sunday, such as `[...MEAL_PLAN_QUERY_KEY, "2026-12-20"]`. */
export const MEAL_PLAN_QUERY_KEY = ["meal-plan"];
/**
 * Shared by every request that changes a plan (generate, regenerate, swap, eaten, rating), so any
 * component can disable the plan's controls while one runs, with useIsMutating.
 */
export const MEAL_PLAN_MUTATION_KEY = ["meal-plan-change"];

/** For regenerate and swap, which rewrite meals. Starts with MEAL_PLAN_MUTATION_KEY, so it also counts as a plan change. */
export function getMealRewriteMutationKey(mealPlanId: string) {
    return [...MEAL_PLAN_MUTATION_KEY, mealPlanId];
}

/**
 * The full key for one week's plan, so the page that reads it and the hooks that change it agree.
 * Keyed by the week's Sunday (YYYY-MM-DD), not an offset from today, so a cached week stays
 * the same week even after the date changes.
 */
export function getWeekPlanQueryKey(weekStartDate: string) {
    return [...MEAL_PLAN_QUERY_KEY, weekStartDate];
}
