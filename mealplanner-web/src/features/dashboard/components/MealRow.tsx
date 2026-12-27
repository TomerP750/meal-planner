import type { MealRating } from "@mealplanner/shared";
import { ArrowLeftRight, Check, Loader2Icon } from "lucide-react";
import type { DashboardMeal } from "../types/dashboard";
import { MEAL_TIME_DISPLAY } from "../constants/mealTimeDisplay";
import { NUTRITION_DISPLAYS } from "../constants/nutritionDisplay";
import { formatShekels } from "../utils/formatters";
import { CopyMealButton } from "./CopyMealButton";
import { MealFoodItem } from "./MealFoodItem";
import { MealRatingButtons } from "./MealRatingButtons";
import { NutritionChip } from "./NutritionChip";

type EatenToggleProps = {
    mealTimeLabel: string;
    isConsumed: boolean;
    isDisabled: boolean;
    onToggle: () => void;
};

function EatenToggle({ mealTimeLabel, isConsumed, isDisabled, onToggle }: EatenToggleProps) {
    const stateClassName = isConsumed
        ? "border-transparent bg-primary text-primary-foreground hover:bg-primary-strong"
        : "border-divider bg-surface text-muted-foreground hover:border-primary hover:text-primary";

    return (
        <button
            type="button"
            aria-pressed={isConsumed}
            aria-label={`${mealTimeLabel} eaten`}
            title={isConsumed ? "Eaten" : "Mark as eaten"}
            onClick={onToggle}
            disabled={isDisabled}
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${stateClassName}`}
        >
            <Check aria-hidden="true" size={18} strokeWidth={2.5} />
        </button>
    );
}

type MealRowProps = {
    meal: DashboardMeal;
    avoidedFoodIds: string[];
    onAvoidFood: (catalogFoodId: string) => void;
    onAllowFood: (catalogFoodId: string) => void;
    favoriteFoodIds: string[];
    onToggleFavorite: (catalogFoodId: string) => void;
    onToggleConsumed: (mealId: string) => void;
    onSwap: (mealId: string) => void;
    onRate: (mealId: string, rating: MealRating) => void;
    /** False for an eaten meal and for a past day. */
    canSwap: boolean;
    /** True while this meal is being replaced: its Swap button shows a spinner. */
    isSwapping: boolean;
    /** True while meals are being rewritten (swap or regenerate). */
    isDisabled: boolean;
};

export function MealRow({
    meal,
    avoidedFoodIds,
    onAvoidFood,
    onAllowFood,
    favoriteFoodIds,
    onToggleFavorite,
    onToggleConsumed,
    onSwap,
    onRate,
    canSwap,
    isSwapping,
    isDisabled,
}: MealRowProps) {
    const { label: mealTimeLabel, icon: MealTimeIcon } = MEAL_TIME_DISPLAY[meal.mealTime];

    return (
        <li className="flex flex-col gap-3 border-t border-divider py-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
                <MealTimeIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-primary" />
                <span className="text-sm font-semibold text-muted-foreground">{mealTimeLabel}</span>
            </div>

            <div className="min-w-0 flex-1">
                <ul className="space-y-0.5 font-semibold">
                    {meal.items.map((item) => (
                        <MealFoodItem
                            key={item.id}
                            item={item}
                            isConsumed={meal.isConsumed}
                            isAvoided={item.catalogFoodId !== null && avoidedFoodIds.includes(item.catalogFoodId)}
                            isFavorite={item.catalogFoodId !== null && favoriteFoodIds.includes(item.catalogFoodId)}
                            isDisabled={isDisabled}
                            onAvoidFood={onAvoidFood}
                            onAllowFood={onAllowFood}
                            onToggleFavorite={onToggleFavorite}
                        />
                    ))}
                </ul>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {NUTRITION_DISPLAYS.map((display) => (
                        <NutritionChip key={display.key} display={display} value={meal.totals[display.key]} />
                    ))}
                    <span className="ml-1 text-sm font-medium text-muted-foreground">{formatShekels(meal.costInShekels)}</span>
                </div>
                {meal.rating && (
                    <div className="mt-3">
                        <MealRatingButtons
                            mealName={meal.name}
                            selectedRating={meal.rating}
                            isDisabled={isDisabled}
                            onRate={(rating) => onRate(meal.id, rating)}
                        />
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
                {/* "invisible" keeps the row's width, so nothing shifts when a meal is ticked as eaten. */}
                <button
                    type="button"
                    aria-label={`Swap ${mealTimeLabel.toLowerCase()}`}
                    aria-busy={isSwapping || undefined}
                    onClick={() => onSwap(meal.id)}
                    disabled={isDisabled}
                    className={`group inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-divider bg-surface px-4 text-sm font-semibold text-foreground transition duration-150 hover:border-transparent hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none ${canSwap ? "" : "invisible"}`}
                >
                    {isSwapping ? (
                        <Loader2Icon aria-hidden="true" size={16} className="animate-spin text-primary motion-reduce:animate-none" />
                    ) : (
                        <ArrowLeftRight
                            aria-hidden="true"
                            size={16}
                            className="text-primary transition-transform duration-300 group-hover:text-primary-foreground group-hover:rotate-180 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
                        />
                    )}
                    {isSwapping ? "Swapping…" : "Swap"}
                </button>
                <CopyMealButton meal={meal} mealTimeLabel={mealTimeLabel} />
                <EatenToggle
                    mealTimeLabel={mealTimeLabel}
                    isConsumed={meal.isConsumed}
                    isDisabled={isDisabled}
                    onToggle={() => onToggleConsumed(meal.id)}
                />

            </div>
        </li>
    );
}
