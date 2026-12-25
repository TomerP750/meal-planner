import { MEAL_TIME_DISPLAY } from "../constants/mealTimeDisplay";
import type { DashboardDay, DashboardMealItem } from "../types/dashboard";
import { findCurrentMeal } from "../utils/currentMeal";
import { formatLongWeekday, formatShekels } from "../utils/formatters";
import { calculateSharePercent, sortItemsByCostDescending } from "../utils/mealBudget";
import { formatItemAmount } from "../utils/mealText";
import { DashboardCard } from "./DashboardCard";

type ItemCostRowProps = {
    item: DashboardMealItem;
    mealCostInShekels: number;
};

function ItemCostRow({ item, mealCostInShekels }: ItemCostRowProps) {
    const shareOfMealPercent = calculateSharePercent(item.costInShekels, mealCostInShekels);

    return (
        <li className="py-2.5">
            <div className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                    {item.name} <span className="text-muted-foreground">{formatItemAmount(item)}</span>
                </span>
                <span className="shrink-0 font-medium text-muted-foreground">{formatShekels(item.costInShekels)}</span>
            </div>
            <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-divider">
                <div
                    className="h-full rounded-full bg-linear-to-r from-primary to-primary-strong"
                    style={{ width: `${shareOfMealPercent}%` }}
                />
            </div>
        </li>
    );
}

type MealBudgetCardProps = {
    day: DashboardDay;
    isToday: boolean;
};

export function MealBudgetCard({ day, isToday }: MealBudgetCardProps) {
    const nextMeal = findCurrentMeal(day.meals);
    const shownMeal = nextMeal ?? day.meals.at(-1);

    if (!shownMeal) {
        return (
            <DashboardCard title="Meal budget" className="max-h-fit">
                <p className="text-sm text-muted-foreground">No meals planned for this day.</p>
            </DashboardCard>
        );
    }

    const { label: mealTimeLabel, icon: MealTimeIcon } = MEAL_TIME_DISPLAY[shownMeal.mealTime];
    const shareOfDayPercent = calculateSharePercent(shownMeal.costInShekels, day.costInShekels);
    const nextMealLabel = isToday ? "Next meal" : "First meal not eaten";
    const dayPossessive = isToday ? "today's" : `${formatLongWeekday(day.date)}'s`;

    return (
        <DashboardCard title="Meal budget" meta={formatShekels(shownMeal.costInShekels)} className="max-h-fit">
            <div className="flex items-center gap-3 border-b border-divider pb-3">
                <MealTimeIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-primary" />
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">{nextMeal ? nextMealLabel : "Last meal"}</p>
                    <p className="truncate font-semibold">{mealTimeLabel}</p>
                </div>
            </div>

            <ul aria-label={`Cost of each food in ${mealTimeLabel.toLowerCase()}`}>
                {sortItemsByCostDescending(shownMeal.items).map((item) => (
                    <ItemCostRow key={item.name} item={item} mealCostInShekels={shownMeal.costInShekels} />
                ))}
            </ul>

            <p className="mt-2 border-t border-divider pt-3 text-sm text-muted-foreground">
                {shareOfDayPercent}% of {dayPossessive} {formatShekels(day.costInShekels)}
            </p>
        </DashboardCard>
    );
}
