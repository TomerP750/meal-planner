import { CalendarOff } from "lucide-react";
import { Button } from "../../../shared/ui/Button/Button";
import { formatLongWeekday, formatMonthDay } from "../utils/formatters";
import { getGenerationOpenDate } from "../utils/weekDates";

type ClosedWeekCardProps = {
    weekStartDate: string;
    todayIsoDate: string;
    onGoToCurrentWeek: () => void;
};

/** Shown when the week in view has no meal plan and one can't be generated: it is over, or too far ahead. */
export function ClosedWeekCard({ weekStartDate, todayIsoDate, onGoToCurrentWeek }: ClosedWeekCardProps) {
    const isPastWeek = weekStartDate < todayIsoDate;
    const openDate = getGenerationOpenDate(weekStartDate);

    return (
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-12 text-center shadow-card">
            <CalendarOff aria-hidden="true" size={40} strokeWidth={1.5} className="text-muted-foreground" />
            <div className="flex flex-col gap-1">
                <h2 className="text-xl font-semibold">
                    {isPastWeek ? "This week had no meal plan" : "It's too early to plan this week"}
                </h2>
                <p className="text-muted-foreground">
                    {isPastWeek
                        ? "This week is over, so a plan can't be generated for it."
                        : `You can generate its plan from ${formatLongWeekday(openDate)}, ${formatMonthDay(openDate)}.`}
                </p>
            </div>
            <Button variant="secondary" onClick={onGoToCurrentWeek}>
                Back to current week
            </Button>
        </section>
    );
}
