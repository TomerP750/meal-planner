import { DAYS_PER_WEEK } from './meal-plans.schemas';

// Week dates as ISO date strings (YYYY-MM-DD). The math runs in UTC on the date alone,
// so the result never depends on the time zone of the machine running it.
// Which date is "today" for the user is decided by the caller (the browser).

const SUNDAY_DAY_INDEX = 0;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export const MAX_WEEKS_AHEAD_TO_GENERATE = 1;

/** Midnight UTC of an ISO date: the value a Prisma `@db.Date` column holds. */
export function isoDateToUtcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

/**
 * The ISO date (YYYY-MM-DD) of a UTC date.
 * Throws a RangeError for an invalid date, such as one parsed from a bad string.
 */
export function utcDateToIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The ISO date a whole number of days later, or earlier for a negative number. */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const shiftedDate = new Date(isoDateToUtcDate(isoDate).getTime() + days * MILLISECONDS_PER_DAY);
  return utcDateToIsoDate(shiftedDate);
}

/** Whether the ISO date is a Sunday, the first day of a plan's week. */
export function isWeekStartDate(isoDate: string): boolean {
  return isoDateToUtcDate(isoDate).getUTCDay() === SUNDAY_DAY_INDEX;
}

/** The Sunday on or before the ISO date: the start of the week it belongs to. */
export function getWeekStartDate(isoDate: string): string {
  const daysSinceSunday = isoDateToUtcDate(isoDate).getUTCDay() - SUNDAY_DAY_INDEX;
  return addDaysToIsoDate(isoDate, -daysSinceSunday);
}

/** Whether a plan can be generated for the week: the week `todayIsoDate` belongs to, or the next one. */
export function canGenerateWeek(weekStartDate: string, todayIsoDate: string): boolean {
  const currentWeekStartDate = getWeekStartDate(todayIsoDate);
  const lastWeekStartDate = addDaysToIsoDate(currentWeekStartDate, MAX_WEEKS_AHEAD_TO_GENERATE * DAYS_PER_WEEK);
  return weekStartDate >= currentWeekStartDate && weekStartDate <= lastWeekStartDate;
}

/** The week's seven ISO dates, Sunday to Saturday. */
export function getWeekIsoDates(weekStartDate: string): string[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => addDaysToIsoDate(weekStartDate, dayIndex));
}
