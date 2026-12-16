import { useState } from "react";
import { DashboardHeader } from "../components/DashboardHeader";
import { SummaryTiles } from "../components/SummaryTiles";
import { TodayMenuCard } from "../components/TodayMenuCard";
import { TodayPrepCard } from "../components/TodayPrepCard";
import { WeekStrip } from "../components/WeekStrip";
import { createSampleDashboardData, createSampleWeekDays } from "../data/sampleDashboardData";
import type { WeekSlideDirection } from "../types/dashboard";
import { formatDateRange } from "../utils/formatters";

const dashboardData = createSampleDashboardData();

export default function DashboardPage() {
    const [weekOffset, setWeekOffset] = useState(0);
    const [slideDirection, setSlideDirection] = useState<WeekSlideDirection | null>(null);
    const [todayMeals, setTodayMeals] = useState(dashboardData.todayMeals);

    function toggleMealConsumed(mealId: string) {
        setTodayMeals((meals) => meals.map((meal) => (meal.id === mealId ? { ...meal, isConsumed: !meal.isConsumed } : meal)));
    }

    function showPreviousWeek() {
        setSlideDirection("previous");
        setWeekOffset((offset) => offset - 1);
    }

    function showNextWeek() {
        setSlideDirection("next");
        setWeekOffset((offset) => offset + 1);
    }

    const { days, todayIndex } = dashboardData;
    const today = days[todayIndex];
    const firstDay = days[0];
    const lastDay = days[days.length - 1];
    const shownWeekDays = weekOffset === 0 ? days : createSampleWeekDays(weekOffset);

    return (
        <div className="space-y-6 pb-16">
            <DashboardHeader weekRangeLabel={formatDateRange(firstDay.date, lastDay.date)} />

            <SummaryTiles data={dashboardData} />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
                <TodayMenuCard today={today} meals={todayMeals} onToggleMealConsumed={toggleMealConsumed} />
                <TodayPrepCard meals={todayMeals} />
            </div>

            <WeekStrip
                days={shownWeekDays}
                weekOffset={weekOffset}
                todayIsoDate={today.date}
                slideDirection={slideDirection}
                onShowPreviousWeek={showPreviousWeek}
                onShowNextWeek={showNextWeek}
            />
        </div>
    );
}
