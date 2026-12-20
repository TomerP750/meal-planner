import { toIsoDate } from "./formatters";

const DAYS_PER_WEEK = 7;

/**
 * The seven ISO dates, Sunday to Saturday, of the week `weekOffset` weeks away from the week
 * holding `today` (0 is this week, -1 last week, 1 next week). Uses the local calendar date.
 */
export function getWeekDates(weekOffset: number, today: Date): string[] {
    const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + weekOffset * DAYS_PER_WEEK);

    return Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) =>
        toIsoDate(new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + dayIndex)),
    );
}
