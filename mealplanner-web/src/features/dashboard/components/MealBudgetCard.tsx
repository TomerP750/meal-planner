import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import type { DashboardMeal, DashboardMealItem } from "../types/dashboard";
import { findCurrentMeal } from "../utils/currentMeal";
import { formatShekels } from "../utils/formatters";
import { calculateSharePercent, sortItemsByCostDescending } from "../utils/mealBudget";
import { formatItemAmount } from "../utils/mealText";
import { DashboardCard } from "./DashboardCard";

type ItemCostRowProps = {
    item: DashboardMealItem;
    mealCostInShekels: number;
};

/** One food, its cost, and a bar for its share of the meal's cost. */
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
    meals: DashboardMeal[];
    dayCostInShekels: number;
};

/**
 * What the current meal costs, food by food, from the most expensive. The current meal is the
 * next one not marked eaten; once every meal is eaten, the day's last meal.
 */
export function MealBudgetCard({ meals, dayCostInShekels }: MealBudgetCardProps) {
    const nextMeal = findCurrentMeal(meals);
    const shownMeal = nextMeal ?? meals.at(-1);

    if (!shownMeal) {
        return (
            <DashboardCard title="Meal budget">
                <p className="text-sm text-muted-foreground">No meals planned for today.</p>
            </DashboardCard>
        );
    }

    const { label: slotLabel, icon: SlotIcon } = MEAL_SLOT_DISPLAY[shownMeal.slot];
    const shareOfDayPercent = calculateSharePercent(shownMeal.costInShekels, dayCostInShekels);

    return (
        <DashboardCard title="Meal budget" meta={formatShekels(shownMeal.costInShekels)}>
            <div className="flex items-center gap-3 border-b border-divider pb-3">
                <SlotIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-primary" />
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">{nextMeal ? "Next meal" : "Last meal"}</p>
                    <p className="truncate font-semibold">{slotLabel}</p>
                </div>
            </div>

            <ul aria-label={`Cost of each food in ${slotLabel.toLowerCase()}`}>
                {sortItemsByCostDescending(shownMeal.items).map((item) => (
                    <ItemCostRow key={item.name} item={item} mealCostInShekels={shownMeal.costInShekels} />
                ))}
            </ul>

            <p className="mt-2 border-t border-divider pt-3 text-sm text-muted-foreground">
                {shareOfDayPercent}% of today's {formatShekels(dayCostInShekels)}
            </p>
        </DashboardCard>
    );
}
