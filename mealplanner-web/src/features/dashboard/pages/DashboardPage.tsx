import { canGenerateWeek, getWeekIsoDates, getWeekStartDate } from "@mealplanner/shared";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "../../../shared/ui/Skeleton/Skeleton";
import plannerService from "../../planner/api/plannerService";
import {
    BODY_MEASUREMENTS_QUERY_KEY,
    getWeekPlanQueryKey,
    PLANNER_SETTINGS_QUERY_KEY,
} from "../../planner/constants/queryKeys";
import { ClosedWeekCard } from "../components/ClosedWeekCard";
import { DashboardCard } from "../components/DashboardCard";
import { DashboardHeader, WeekPlanActions } from "../components/DashboardHeader";
import { DayMenuCard } from "../components/DayMenuCard";
import { EmptyWeekPlanCard } from "../components/EmptyWeekPlanCard";
import { MealBudgetCard } from "../components/MealBudgetCard";
import { SummaryTiles } from "../components/SummaryTiles";
import { WeekStrip } from "../components/WeekStrip";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { toDashboardData } from "../utils/toDashboardData";
import { formatDateRange, toLocalIsoDate } from "../utils/formatters";

const PLANNED_WEEK_TITLE = "Your week is planned";
const UNPLANNED_WEEK_TITLE = "No plan for this week";

function WeekPlanSkeleton() {
    return (
        <div role="status" aria-label="Loading this week's plan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} shape="card" className="h-32" />
            ))}
        </div>
    );
}

export default function DashboardPage() {
    // "Today" is the user's local date, so the week flips at their midnight, not the server's.
    const todayIsoDate = toLocalIsoDate(new Date());
    const { selectedDate, selectDate } = useSelectedDate(todayIsoDate);
    const weekStartDate = getWeekStartDate(selectedDate);
    const weekDates = getWeekIsoDates(weekStartDate);

    const weekPlanQuery = useQuery({
        queryKey: getWeekPlanQueryKey(weekStartDate),
        queryFn: () => plannerService.getMealPlanByWeek(weekStartDate),
        select: ({ mealPlan }) => (mealPlan ? toDashboardData(mealPlan) : null),
    });
    // Queried here rather than in the tile, so they load alongside the week plan instead of after it.
    const settingsQuery = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });
    const bodyQuery = useQuery({
        queryKey: BODY_MEASUREMENTS_QUERY_KEY,
        queryFn: plannerService.getBodyMeasurements,
    });

    const weekPlan = weekPlanQuery.data ?? null;
    const selectedDay = weekPlan?.days.find((day) => day.date === selectedDate);
    const isTodaySelected = selectedDate === todayIsoDate;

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
                canGenerateWeek(weekStartDate, todayIsoDate) ? (
                    <EmptyWeekPlanCard key={weekStartDate} weekStartDate={weekStartDate} />
                ) : (
                    <ClosedWeekCard
                        weekStartDate={weekStartDate}
                        todayIsoDate={todayIsoDate}
                        onGoToCurrentWeek={() => selectDate(todayIsoDate)}
                    />
                )
            )}

            {weekPlan && (
                <SummaryTiles
                    data={weekPlan}
                    goalType={settingsQuery.data?.nutritionTargets.goalType}
                    isGoalLoading={settingsQuery.isPending}
                    body={bodyQuery.data}
                    isBodyLoading={bodyQuery.isPending}
                />
            )}

            <WeekStrip
                weekDates={weekDates}
                plannedDays={weekPlan?.days ?? []}
                isPlanLoaded={weekPlanQuery.isSuccess}
                todayIsoDate={todayIsoDate}
                selectedDate={selectedDate}
                onSelectDate={selectDate}
            />

            {weekPlan && selectedDay && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
                    <DayMenuCard
                        key={selectedDate}
                        day={selectedDay}
                        isToday={isTodaySelected}
                        isPast={selectedDate < todayIsoDate}
                        mealPlanId={weekPlan.mealPlanId}
                        weekStartDate={weekStartDate}
                    />
                    <MealBudgetCard day={selectedDay} isToday={isTodaySelected} />
                </div>
            )}
        </div>
    );
}
