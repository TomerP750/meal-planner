const wholeNumberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const shekelFormatter = new Intl.NumberFormat("en-IL", {
    style: "currency",
    currency: "ILS",
    maximumFractionDigits: 0,
});

const monthDayFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const weekdayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const longWeekdayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "long" });

export function formatWholeNumber(value: number): string {
    return wholeNumberFormatter.format(value);
}

export function formatShekels(amountInShekels: number): string {
    return shekelFormatter.format(amountInShekels);
}

/** Parses YYYY-MM-DD as a local date, so the day never shifts with the time zone. */
export function parseIsoDate(isoDate: string): Date {
    const [year, month, day] = isoDate.split("-").map(Number);
    return new Date(year, month - 1, day);
}

/** The local calendar date as YYYY-MM-DD. */
export function toLocalIsoDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

export function formatMonthDay(isoDate: string): string {
    return monthDayFormatter.format(parseIsoDate(isoDate));
}

export function formatShortWeekday(isoDate: string): string {
    return weekdayFormatter.format(parseIsoDate(isoDate));
}

export function formatLongWeekday(isoDate: string): string {
    return longWeekdayFormatter.format(parseIsoDate(isoDate));
}

/** "Dec 13 – Dec 19" for a week's first and last ISO dates. */
export function formatDateRange(firstIsoDate: string, lastIsoDate: string): string {
    return `${formatMonthDay(firstIsoDate)} – ${formatMonthDay(lastIsoDate)}`;
}
