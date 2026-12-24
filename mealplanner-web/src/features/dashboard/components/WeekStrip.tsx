import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Flame, type LucideIcon } from "lucide-react";
import type { DashboardDay } from "../types/dashboard";
import { formatDateRange, formatShekels, formatShortWeekday, formatWholeNumber, parseIsoDate } from "../utils/formatters";
import { getOpeningDateOfWeek, getWeekOffset } from "../utils/weekDates";
import { DashboardCard } from "./DashboardCard";

type WeekDirection = "previous" | "next";

const WEEK_COUNT_BY_DIRECTION: Record<WeekDirection, number> = { previous: -1, next: 1 };

const SLIDE_CLASS_NAME_BY_DIRECTION: Record<WeekDirection, string> = {
    next: "animate-slide-in-from-right motion-reduce:animate-none",
    previous: "animate-slide-in-from-left motion-reduce:animate-none",
};

type DayCellProps = {
    date: string;
    plannedDay: DashboardDay | undefined;
    isPlanLoaded: boolean;
    isToday: boolean;
    isPast: boolean;
    isSelected: boolean;
    onSelect: () => void;
};

const HIGHLIGHTED_CELL_CLASS_NAME =
    "border-transparent bg-linear-to-br from-primary to-primary-strong text-primary-foreground shadow-card ring-4 ring-primary/15 lg:-translate-y-1";
const SELECTABLE_CELL_CLASS_NAME = "cursor-pointer hover:border-primary/40 hover:bg-surface-hover";

function getPlainCellClassName({ isToday, isPast }: Pick<DayCellProps, "isToday" | "isPast">): string {
    const borderClassName = isToday ? "border-primary" : "border-divider";
    const toneClassName = isPast ? "bg-surface-soft text-muted-foreground" : "bg-surface";
    return `${borderClassName} ${toneClassName}`;
}

function DayCell({ date, plannedDay, isPlanLoaded, isToday, isPast, isSelected, onSelect }: DayCellProps) {
    const isHighlighted = plannedDay ? isSelected : isToday;
    const mutedClassName = isHighlighted ? "text-primary-foreground/80" : "text-muted-foreground";
    const stateClassName = isHighlighted
        ? HIGHLIGHTED_CELL_CLASS_NAME
        : `${getPlainCellClassName({ isToday, isPast })} ${plannedDay ? SELECTABLE_CELL_CLASS_NAME : ""}`;

    return (
        <li>
            <button
                type="button"
                aria-pressed={plannedDay ? isSelected : undefined}
                disabled={!plannedDay}
                onClick={onSelect}
                className={`relative flex h-full w-full flex-col items-center gap-1 rounded-2xl border px-2 pt-5 pb-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${stateClassName}`}
            >
                {isToday && (
                    <span className="absolute -top-2.5 rounded-full bg-lime-300 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-emerald-950 uppercase">
                        Today
                    </span>
                )}
                <span className={`text-xs font-semibold ${mutedClassName}`}>{formatShortWeekday(date)}</span>
                <span className="text-3xl leading-none font-bold">{parseIsoDate(date).getDate()}</span>
                <span className="mt-2 flex min-h-9 flex-col items-center justify-center gap-1">
                    {plannedDay && (
                        <>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold">
                                <Flame aria-hidden="true" size={13} className={isHighlighted ? "" : "text-kcal"} />
                                {formatWholeNumber(plannedDay.totals.kcal)}
                            </span>
                            <span className={`text-xs ${mutedClassName}`}>{formatShekels(plannedDay.costInShekels)}</span>
                        </>
                    )}
                    {!plannedDay && isPlanLoaded && (
                        <span className={`text-center text-xs ${mutedClassName}`}>Not generated yet</span>
                    )}
                </span>
            </button>
        </li>
    );
}

type WeekArrowButtonProps = {
    icon: LucideIcon;
    label: string;
    positionClassName: string;
    onClick: () => void;
};

function WeekArrowButton({ icon: Icon, label, positionClassName, onClick }: WeekArrowButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className={`absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-divider bg-surface text-foreground shadow-card transition-colors duration-150 hover:border-transparent hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${positionClassName}`}
        >
            <Icon aria-hidden="true" size={20} />
        </button>
    );
}

const WEEK_TITLES_BY_OFFSET: Record<number, string> = {
    [-1]: "Last week",
    0: "This week",
    1: "Next week",
};

type WeekStripProps = {
    weekDates: string[];
    plannedDays: DashboardDay[];
    isPlanLoaded: boolean;
    todayIsoDate: string;
    selectedDate: string;
    onSelectDate: (date: string) => void;
};

export function WeekStrip({ weekDates, plannedDays, isPlanLoaded, todayIsoDate, selectedDate, onSelectDate }: WeekStripProps) {
    const [slideDirection, setSlideDirection] = useState<WeekDirection | null>(null);

    const weekStartDate = weekDates[0];
    const weekRangeLabel = formatDateRange(weekStartDate, weekDates[weekDates.length - 1]);
    const plannedDaysByDate = new Map(plannedDays.map((plannedDay) => [plannedDay.date, plannedDay]));
    const title = WEEK_TITLES_BY_OFFSET[getWeekOffset(weekStartDate, todayIsoDate)] ?? `Week of ${weekRangeLabel}`;
    const slideClassName = slideDirection ? SLIDE_CLASS_NAME_BY_DIRECTION[slideDirection] : "";

    function showWeek(direction: WeekDirection) {
        setSlideDirection(direction);
        onSelectDate(getOpeningDateOfWeek(weekStartDate, WEEK_COUNT_BY_DIRECTION[direction], todayIsoDate));
    }

    return (
        <DashboardCard title={title} icon={CalendarDays} meta={weekRangeLabel} className="relative">
            <WeekArrowButton
                icon={ChevronLeft}
                label="Show previous week"
                positionClassName="left-1 sm:left-0 sm:-translate-x-1/2"
                onClick={() => showWeek("previous")}
            />
            <div className="overflow-hidden">
                {/* Keyed by week so the row mounts again and replays the slide. */}
                <ol
                    key={weekStartDate}
                    aria-live="polite"
                    className={`grid auto-cols-[minmax(5.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pt-4 pb-2 ${slideClassName}`}
                >
                    {weekDates.map((date) => (
                        <DayCell
                            key={date}
                            date={date}
                            plannedDay={plannedDaysByDate.get(date)}
                            isPlanLoaded={isPlanLoaded}
                            isToday={date === todayIsoDate}
                            isPast={date < todayIsoDate}
                            isSelected={date === selectedDate}
                            onSelect={() => onSelectDate(date)}
                        />
                    ))}
                </ol>
            </div>
            <WeekArrowButton
                icon={ChevronRight}
                label="Show next week"
                positionClassName="right-1 sm:right-0 sm:translate-x-1/2"
                onClick={() => showWeek("next")}
            />
        </DashboardCard>
    );
}
