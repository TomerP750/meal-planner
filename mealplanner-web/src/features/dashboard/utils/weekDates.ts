import { addDaysToIsoDate, DAYS_PER_WEEK, getWeekStartDate } from "@mealplanner/shared";

/**
 * The Sunday (YYYY-MM-DD) of the week `weekOffset` weeks away from the week holding
 * today (0 is this week, -1 last week, 1 next week).
 * @param todayIsoDate today in the user's time zone, as YYYY-MM-DD.
 */
export function getWeekStartDateForOffset(todayIsoDate: string, weekOffset: number): string {
    return addDaysToIsoDate(getWeekStartDate(todayIsoDate), weekOffset * DAYS_PER_WEEK);
}
