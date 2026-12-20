import { ArrowLeftRight, Check } from "lucide-react";
import type { DashboardMeal } from "../types/dashboard";
import { MEAL_SLOT_DISPLAY } from "../constants/mealSlotDisplay";
import { NUTRITION_DISPLAYS } from "../constants/nutritionDisplay";
import { formatShekels } from "../utils/formatters";
import { formatItemAmount } from "../utils/mealText";
import { CopyMealButton } from "./CopyMealButton";
import { NutritionChip } from "./NutritionChip";

type EatenToggleProps = {
    slotLabel: string;
    isConsumed: boolean;
    onToggle: () => void;
};

function EatenToggle({ slotLabel, isConsumed, onToggle }: EatenToggleProps) {
    const stateClassName = isConsumed
        ? "border-transparent bg-primary text-primary-foreground hover:bg-primary-strong"
        : "border-divider bg-surface text-muted-foreground hover:border-primary hover:text-primary";

    return (
        <button
            type="button"
            aria-pressed={isConsumed}
            aria-label={`${slotLabel} eaten`}
            title={isConsumed ? "Eaten" : "Mark as eaten"}
            onClick={onToggle}
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${stateClassName}`}
        >
            <Check aria-hidden="true" size={18} strokeWidth={2.5} />
        </button>
    );
}

type MealRowProps = {
    meal: DashboardMeal;
    /** Omitted until the "eaten" request is connected; the toggle is then hidden. */
    onToggleConsumed?: (mealId: string) => void;
};

export function MealRow({ meal, onToggleConsumed }: MealRowProps) {
    const { label: slotLabel, icon: SlotIcon } = MEAL_SLOT_DISPLAY[meal.slot];
    const foodsLabel = meal.items.map((item) => `${item.name} ${formatItemAmount(item)}`).join(" · ");

    return (
        <li className="flex flex-col gap-3 border-t border-divider py-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
                <SlotIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-primary" />
                <span className="text-sm font-semibold text-muted-foreground">{slotLabel}</span>
            </div>

            <div className="min-w-0 flex-1">
                <p className={`font-semibold ${meal.isConsumed ? "text-muted-foreground" : ""}`}>{foodsLabel}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {NUTRITION_DISPLAYS.map((display) => (
                        <NutritionChip key={display.key} display={display} value={meal.totals[display.key]} />
                    ))}
                    <span className="ml-1 text-sm font-medium text-muted-foreground">{formatShekels(meal.costInShekels)}</span>
                </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
                {/* An eaten meal can't be swapped; "invisible" keeps the row's width so nothing shifts. */}
                <button
                    type="button"
                    aria-label={`Swap ${slotLabel.toLowerCase()}`}
                    className={`group inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-divider bg-surface px-4 text-sm font-semibold text-foreground transition duration-150 hover:border-transparent hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] motion-reduce:transition-none ${meal.isConsumed ? "invisible" : ""}`}
                >
                    <ArrowLeftRight
                        aria-hidden="true"
                        size={16}
                        className="text-primary transition-transform duration-300 group-hover:text-primary-foreground group-hover:rotate-180 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
                    />
                    Swap
                </button>
                <CopyMealButton meal={meal} slotLabel={slotLabel} />
                {onToggleConsumed && (
                    <EatenToggle slotLabel={slotLabel} isConsumed={meal.isConsumed} onToggle={() => onToggleConsumed(meal.id)} />
                )}
            </div>
        </li>
    );
}
