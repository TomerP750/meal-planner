import { CalendarDays, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Flame, type LucideIcon } from "lucide-react";
import type { DashboardDay, WeekSlideDirection } from "../types/dashboard";
import { formatDateRange, formatShekels, formatShortWeekday, formatWholeNumber, parseIsoDate } from "../utils/formatters";
import { DashboardCard } from "./DashboardCard";

const SLIDE_CLASS_NAME_BY_DIRECTION: Record<WeekSlideDirection, string> = {
    next: "animate-slide-in-from-right motion-reduce:animate-none",
    previous: "animate-slide-in-from-left motion-reduce:animate-none",
};

type DayCellProps = {
    /** YYYY-MM-DD. */
    date: string;
    /** The planned day, or undefined when the week has no plan. */
    plannedDay: DashboardDay | undefined;
    isToday: boolean;
    isPast: boolean;
};

function TargetStatusIcon({ isWithinTargets }: { isWithinTargets: boolean }) {
    if (isWithinTargets) {
        return <CircleCheck aria-label="Within targets" size={18} />;
    }
    return <CircleAlert aria-label="Outside targets" size={18} />;
}

type DayPlanSummaryProps = {
    plannedDay: DashboardDay;
    flameClassName: string;
    costClassName: string;
    statusClassName: string;
};

function DayPlanSummary({ plannedDay, flameClassName, costClassName, statusClassName }: DayPlanSummaryProps) {
    return (
        <>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold">
                <Flame aria-hidden="true" size={13} className={flameClassName} />
                {formatWholeNumber(plannedDay.totals.kcal)}
            </span>
            <span className={`text-xs ${costClassName}`}>{formatShekels(plannedDay.costInShekels)}</span>
            <span className={`mt-1 ${statusClassName}`}>
                <TargetStatusIcon isWithinTargets={plannedDay.isWithinTargets} />
            </span>
        </>
    );
}

function TodayCell({ date, plannedDay }: Pick<DayCellProps, "date" | "plannedDay">) {
    return (
        <li className="relative flex flex-col items-center gap-1 rounded-2xl bg-linear-to-br from-primary to-primary-strong px-2 pt-5 pb-4 text-primary-foreground shadow-card ring-4 ring-primary/15 lg:-translate-y-1">
            <span className="absolute -top-2.5 rounded-full bg-lime-300 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-emerald-950 uppercase">
                Today
            </span>
            <span className="text-xs font-semibold text-primary-foreground/80">{formatShortWeekday(date)}</span>
            <span className="text-3xl leading-none font-bold">{parseIsoDate(date).getDate()}</span>
            {plannedDay && (
                <DayPlanSummary plannedDay={plannedDay} flameClassName="" costClassName="text-primary-foreground/80" statusClassName="" />
            )}
        </li>
    );
}

function DayCell({ date, plannedDay, isToday, isPast }: DayCellProps) {
    if (isToday) {
        return <TodayCell date={date} plannedDay={plannedDay} />;
    }

    const toneClassName = isPast ? "bg-surface-soft text-muted-foreground" : "bg-surface";
    const statusClassName = plannedDay?.isWithinTargets ? "text-primary" : "text-warning";

    return (
        <li className={`flex flex-col items-center gap-1 rounded-2xl border border-divider px-2 pt-5 pb-4 transition-colors hover:border-primary/40 hover:bg-surface-hover motion-reduce:transition-none ${toneClassName}`}>
            <span className="text-xs font-semibold text-muted-foreground">{formatShortWeekday(date)}</span>
            <span className="text-3xl leading-none font-bold">{parseIsoDate(date).getDate()}</span>
            {plannedDay && (
                <DayPlanSummary plannedDay={plannedDay} flameClassName="text-kcal" costClassName="text-muted-foreground" statusClassName={statusClassName} />
            )}
        </li>
    );
}

type WeekArrowButtonProps = {
    icon: LucideIcon;
    label: string;
    /** Which card edge the button straddles. */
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
    /** The week's seven YYYY-MM-DD dates, Sunday first. Shown even when the week has no plan. */
    weekDates: string[];
    /** The week's planned days; empty when the week has no plan. */
    plannedDays: DashboardDay[];
    /** 0 is this week, -1 last week, 1 next week. */
    weekOffset: number;
    /** YYYY-MM-DD; marks today and the days before it. */
    todayIsoDate: string;
    /** The way the user last moved; null before any move, so the first render doesn't animate. */
    slideDirection: WeekSlideDirection | null;
    onShowPreviousWeek: () => void;
    onShowNextWeek: () => void;
};

export function WeekStrip({ weekDates, plannedDays, weekOffset, todayIsoDate, slideDirection, onShowPreviousWeek, onShowNextWeek }: WeekStripProps) {
    const weekRangeLabel = formatDateRange(weekDates[0], weekDates[weekDates.length - 1]);
    const plannedDaysByDate = new Map(plannedDays.map((plannedDay) => [plannedDay.date, plannedDay]));
    const title = WEEK_TITLES_BY_OFFSET[weekOffset] ?? `Week of ${weekRangeLabel}`;
    const slideClassName = slideDirection ? SLIDE_CLASS_NAME_BY_DIRECTION[slideDirection] : "";

    return (
        <DashboardCard title={title} icon={CalendarDays} meta={weekRangeLabel} className="relative">
            {/* On small screens the buttons stay inside the card so the page edge can't clip them. */}
            <WeekArrowButton
                icon={ChevronLeft}
                label="Show previous week"
                positionClassName="left-1 sm:left-0 sm:-translate-x-1/2"
                onClick={onShowPreviousWeek}
            />
            {/* Clips the row while it slides, so no scrollbar flashes under it. */}
            <div className="overflow-hidden">
                {/* Keyed by week so the row mounts again and replays the slide. */}
                <ol
                    key={weekOffset}
                    aria-live="polite"
                    className={`grid auto-cols-[minmax(5.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pt-4 pb-2 ${slideClassName}`}
                >
                    {weekDates.map((date) => (
                        <DayCell
                            key={date}
                            date={date}
                            plannedDay={plannedDaysByDate.get(date)}
                            isToday={date === todayIsoDate}
                            isPast={date < todayIsoDate}
                        />
                    ))}
                </ol>
            </div>
            <WeekArrowButton
                icon={ChevronRight}
                label="Show next week"
                positionClassName="right-1 sm:right-0 sm:translate-x-1/2"
                onClick={onShowNextWeek}
            />
        </DashboardCard>
    );
}
