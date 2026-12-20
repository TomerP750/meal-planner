// TanStack Query keys for the planner's server data, shared by every page that reads or changes it.
export const PLANNER_SETTINGS_QUERY_KEY = ["planner-settings"];
export const BODY_MEASUREMENTS_QUERY_KEY = ["body-measurements"];
/** Prefix for one week's plan; the full key adds the week, such as `[...MEAL_PLAN_QUERY_KEY, week]`. */
export const MEAL_PLAN_QUERY_KEY = ["meal-plan"];
