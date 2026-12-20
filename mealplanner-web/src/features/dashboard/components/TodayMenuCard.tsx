import type { DashboardDay, DashboardMeal } from "../types/dashboard";
import { formatLongWeekday, formatShekels, formatWholeNumber } from "../utils/formatters";
import { DashboardCard } from "./DashboardCard";
import { MealRow } from "./MealRow";

type TodayMenuCardProps = {
    today: DashboardDay;
    meals: DashboardMeal[];
    onToggleMealConsumed?: (mealId: string) => void;
};

export function TodayMenuCard({ today, meals, onToggleMealConsumed }: TodayMenuCardProps) {
    return (
        <DashboardCard
            title={`Today's menu · ${formatLongWeekday(today.date)}`}
            meta={`${formatWholeNumber(today.totals.kcal)} kcal · ${formatShekels(today.costInShekels)}`}
        >
            <ul>
                {meals.map((meal) => (
                    <MealRow key={meal.id} meal={meal} onToggleConsumed={onToggleMealConsumed} />
                ))}
            </ul>
        </DashboardCard>
    );
}
