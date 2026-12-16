import type { DashboardMeal } from "../types/dashboard";
import { findCurrentMeal } from "../utils/currentMeal";
import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import { DashboardCard } from "./DashboardCard";

function CurrentMealSteps({ meal }: { meal: DashboardMeal }) {
    const { label: slotLabel, icon: SlotIcon } = MEAL_SLOT_DISPLAY[meal.slot];

    return (
        <>
            <div className="flex items-center gap-3 border-b border-primary-foreground/20 pb-3">
                <SlotIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0" />
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary-foreground/75">{slotLabel}</p>
                    <p className="truncate font-semibold">{meal.name}</p>
                </div>
            </div>

            <ol className="mt-4 space-y-3">
                {meal.preparationSteps.map((step, stepIndex) => (
                    <li key={step} className="flex gap-3 text-sm">
                        {/* Lime matches the week strip's "Today" badge; in dark mode the green turns light, so the number follows the text. */}
                        <span className="w-4 shrink-0 text-right font-bold text-lime-300 dark:text-primary-foreground">{stepIndex + 1}</span>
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

/** How to make the current meal, on the page's one solid green card. */
export function TodayPrepCard({ meals }: TodayPrepCardProps) {
    const currentMeal = findCurrentMeal(meals);

    return (
        <DashboardCard title="Prep now" tone="highlight">
            {currentMeal ? (
                <CurrentMealSteps meal={currentMeal} />
            ) : (
                <p className="text-sm text-primary-foreground/80">All meals done for today.</p>
            )}
        </DashboardCard>
    );
}
