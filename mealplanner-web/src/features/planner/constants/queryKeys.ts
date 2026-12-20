// TanStack Query keys for the planner's server data, shared by every page that reads or changes it.
export const PLANNER_SETTINGS_QUERY_KEY = ["planner-settings"];
export const BODY_MEASUREMENTS_QUERY_KEY = ["body-measurements"];
/** Prefix for one week's plan; the full key adds the week, such as `[...MEAL_PLAN_QUERY_KEY, week]`. */
export const MEAL_PLAN_QUERY_KEY = ["meal-plan"];

/** The full key for one week's plan, so the page that reads it and the hooks that change it agree. */
export function getWeekPlanQueryKey(weekOffset: number) {
    return [...MEAL_PLAN_QUERY_KEY, weekOffset];
}
