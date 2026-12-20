import { useToggleMealConsumed } from "../hooks/useToggleMealConsumed";
import type { DashboardDay, DashboardMeal } from "../types/dashboard";
import { formatLongWeekday, formatShekels, formatWholeNumber } from "../utils/formatters";
import { buildDayCopyText } from "../utils/mealText";
import { CopyTextButton } from "./CopyTextButton";
import { DashboardCard } from "./DashboardCard";
import { MealRow } from "./MealRow";

type TodayMenuCardProps = {
    today: DashboardDay;
    meals: DashboardMeal[];
    /** The plan the meals belong to, for the eaten toggle. */
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the week on screen, so marking a meal eaten refreshes that week. */
    weekStartDate: string;
};

export function TodayMenuCard({ today, meals, mealPlanId, weekStartDate }: TodayMenuCardProps) {
    const { toggleMealConsumed } = useToggleMealConsumed({ mealPlanId, weekStartDate });

    return (
        <DashboardCard
            title={`Today's menu · ${formatLongWeekday(today.date)}`}
            meta={
                <span className="flex items-center gap-3">
                    {formatWholeNumber(today.totals.kcal)} kcal · {formatShekels(today.costInShekels)}
                    <CopyTextButton
                        getText={() => buildDayCopyText(meals)}
                        accessibleLabel="Copy all of today's meals as text"
                        copiedAnnouncement="Today's meals copied"
                        visibleLabel="Copy all"
                    />
                </span>
            }
        >
            <ul>
                {meals.map((meal) => (
                    <MealRow key={meal.id} meal={meal} onToggleConsumed={toggleMealConsumed} />
                ))}
            </ul>
        </DashboardCard>
    );
}
