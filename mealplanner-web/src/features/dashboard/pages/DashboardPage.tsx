import { useState } from "react";
import { getWeekIsoDates } from "@mealplanner/shared";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "../../../shared/ui/Skeleton/Skeleton";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey } from "../../planner/constants/queryKeys";
import { DashboardCard } from "../components/DashboardCard";
import { DashboardHeader, WeekPlanActions } from "../components/DashboardHeader";
import { EmptyWeekPlanCard } from "../components/EmptyWeekPlanCard";
import { MealBudgetCard } from "../components/MealBudgetCard";
import { SummaryTiles } from "../components/SummaryTiles";
import { TodayMenuCard } from "../components/TodayMenuCard";
import { WeekStrip } from "../components/WeekStrip";
import type { WeekSlideDirection } from "../types/dashboard";
import { toDashboardData } from "../utils/toDashboardData";
import { formatDateRange, toIsoDate } from "../utils/formatters";
import { getWeekStartDateForOffset } from "../utils/weekDates";

const PLANNED_WEEK_TITLE = "Your week is planned";
const UNPLANNED_WEEK_TITLE = "No plan for this week";

function WeekPlanSkeleton() {
    return (
        <div role="status" aria-label="Loading this week's plan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} shape="card" className="h-32" />
            ))}
        </div>
    );
}

export default function DashboardPage() {
    const [weekOffset, setWeekOffset] = useState(0);
    const [slideDirection, setSlideDirection] = useState<WeekSlideDirection | null>(null);

    // "Today" is the user's local date, so the week flips at their midnight, not the server's.
    const todayIsoDate = toIsoDate(new Date());
    const weekStartDate = getWeekStartDateForOffset(todayIsoDate, weekOffset);
    const weekDates = getWeekIsoDates(weekStartDate);

    const weekPlanQuery = useQuery({
        queryKey: getWeekPlanQueryKey(weekStartDate),
        queryFn: () => plannerService.getMealPlanByWeek(weekStartDate),
        select: ({ mealPlan }) => (mealPlan ? toDashboardData(mealPlan, todayIsoDate) : null),
    });

    function showPreviousWeek() {
        setSlideDirection("previous");
        setWeekOffset((offset) => offset - 1);
    }

    function showNextWeek() {
        setSlideDirection("next");
        setWeekOffset((offset) => offset + 1);
    }

    const weekPlan = weekPlanQuery.data ?? null;
    const todayPlannedDay = weekPlan?.days.find((day) => day.date === todayIsoDate);

    return (
        <div className="space-y-6 pb-16">
            <DashboardHeader
                weekRangeLabel={formatDateRange(weekDates[0], weekDates[weekDates.length - 1])}
                title={weekPlan ? PLANNED_WEEK_TITLE : UNPLANNED_WEEK_TITLE}
                actions={
                    // Keyed by week, so an error from one week's request doesn't stay on the next week.
                    weekPlan ? (
                        <WeekPlanActions key={weekStartDate} mealPlanId={weekPlan.mealPlanId} weekStartDate={weekStartDate} />
                    ) : undefined
                }
            />

            {weekPlanQuery.isPending && <WeekPlanSkeleton />}

            {weekPlanQuery.isError && (
                <DashboardCard title="Couldn't load this week's plan">
                    <p role="alert" className="text-muted-foreground">Check your connection and try again.</p>
                </DashboardCard>
            )}

            {weekPlanQuery.isSuccess && !weekPlan && (
                <EmptyWeekPlanCard key={weekStartDate} weekStartDate={weekStartDate} />
            )}

            {weekPlan && (
                <>
                    <SummaryTiles data={weekPlan} />

                    {todayPlannedDay && (
                        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
                            <TodayMenuCard
                                today={todayPlannedDay}
                                meals={weekPlan.todayMeals}
                                mealPlanId={weekPlan.mealPlanId}
                                weekStartDate={weekStartDate}
                            />
                            <MealBudgetCard meals={weekPlan.todayMeals} dayCostInShekels={todayPlannedDay.costInShekels} />
                        </div>
                    )}
                </>
            )}

            {/* Always shown: its arrows are the only way to move between weeks. */}
            <WeekStrip
                weekDates={weekDates}
                plannedDays={weekPlan?.days ?? []}
                weekOffset={weekOffset}
                todayIsoDate={todayIsoDate}
                slideDirection={slideDirection}
                onShowPreviousWeek={showPreviousWeek}
                onShowNextWeek={showNextWeek}
            />
        </div>
    );
}
