import { MEAL_SLOTS } from "@mealplanner/shared";
import type { DashboardMeal } from "../types/dashboard";
import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import { DashboardCard } from "./DashboardCard";

function CurrentMealSteps({ meal }: { meal: DashboardMeal }) {
    const { label: slotLabel, icon: SlotIcon } = MEAL_SLOT_DISPLAY[meal.slot];

    return (
        <>
            <div className="flex items-center gap-3 border-b border-divider pb-3">
                <SlotIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-primary" />
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">{slotLabel}</p>
                    <p className="truncate font-semibold">{meal.name}</p>
                </div>
            </div>

            <ol className="mt-4 space-y-3">
                {meal.preparationSteps.map((step, stepIndex) => (
                    <li key={step} className="flex gap-3 text-sm">
                        <span className="w-4 shrink-0 text-right font-bold text-primary">{stepIndex + 1}</span>
                        <span>{step}</span>
                    </li>
                ))}
            </ol>
        </>
    );
}

type TodayPrepCardProps = {
    meals: DashboardMeal[];
};

/**
 * The current meal is the first one of the day, in slot order, not yet marked eaten.
 * The plan stores no meal times, so the eaten checkbox is what moves it along.
 */
function findCurrentMeal(meals: DashboardMeal[]): DashboardMeal | undefined {
    return meals
        .filter((meal) => !meal.isConsumed)
        .sort((first, second) => MEAL_SLOTS.indexOf(first.slot) - MEAL_SLOTS.indexOf(second.slot))[0];
}

/** How to make the current meal. */
export function TodayPrepCard({ meals }: TodayPrepCardProps) {
    const currentMeal = findCurrentMeal(meals);

    return (
        <DashboardCard title="Prep now">
            {currentMeal ? (
                <CurrentMealSteps meal={currentMeal} />
            ) : (
                <p className="text-sm text-muted-foreground">All meals done for today.</p>
            )}
        </DashboardCard>
    );
}
