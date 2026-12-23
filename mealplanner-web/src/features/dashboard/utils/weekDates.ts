import {
    addDaysToIsoDate,
    DAYS_PER_WEEK,
    getWeekStartDate,
    isoDateToUtcDate,
    MAX_WEEKS_AHEAD_TO_GENERATE,
} from "@mealplanner/shared";

const MILLISECONDS_PER_WEEK = DAYS_PER_WEEK * 24 * 60 * 60 * 1000;

export function getWeekOffset(weekStartDate: string, todayIsoDate: string): number {
    const currentWeekStartDate = getWeekStartDate(todayIsoDate);
    const difference = isoDateToUtcDate(weekStartDate).getTime() - isoDateToUtcDate(currentWeekStartDate).getTime();
    return difference / MILLISECONDS_PER_WEEK;
}

/** The first date on which a later week's plan can be generated. */
export function getGenerationOpenDate(weekStartDate: string): string {
    return addDaysToIsoDate(weekStartDate, -MAX_WEEKS_AHEAD_TO_GENERATE * DAYS_PER_WEEK);
}

export function getOpeningDateOfWeek(weekStartDate: string, weekCount: number, todayIsoDate: string): string {
    const newWeekStartDate = addDaysToIsoDate(weekStartDate, weekCount * DAYS_PER_WEEK);
    return newWeekStartDate === getWeekStartDate(todayIsoDate) ? todayIsoDate : newWeekStartDate;
}
