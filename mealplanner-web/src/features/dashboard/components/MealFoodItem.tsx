import { Ban, Heart } from "lucide-react";
import { useState } from "react";
import { FOOD_CATEGORY_DISPLAY } from "../constants/foodCategoryDisplay";
import type { DashboardMealItem } from "../types/dashboard";
import { formatItemAmount } from "../utils/mealText";

type FavoriteFoodButtonProps = {
    foodName: string;
    isFavorite: boolean;
    isDisabled: boolean;
    onToggle: () => void;
};

function FavoriteFoodButton({ foodName, isFavorite, isDisabled, onToggle }: FavoriteFoodButtonProps) {
    return (
        <button
            type="button"
            aria-pressed={isFavorite}
            aria-label={`${foodName} is a favorite`}
            title={isFavorite ? "Remove from favorites" : "Add to favorites"}
            onClick={onToggle}
            disabled={isDisabled}
            className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${isFavorite ? "text-primary" : "text-muted-foreground"}`}
        >
            <Heart aria-hidden="true" size={14} className={isFavorite ? "fill-current" : ""} />
        </button>
    );
}

type AvoidFoodControlProps = {
    foodName: string;
    isDisabled: boolean;
    onAvoid: () => void;
};

/** Asks before avoiding, because it affects every future plan. */
function AvoidFoodControl({ foodName, isDisabled, onAvoid }: AvoidFoodControlProps) {
    const [isConfirming, setIsConfirming] = useState(false);

    if (!isConfirming) {
        return (
            <button
                type="button"
                aria-label={`Avoid ${foodName} in future meals`}
                title="Avoid this food"
                onClick={() => setIsConfirming(true)}
                disabled={isDisabled}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
                <Ban aria-hidden="true" size={14} />
            </button>
        );
    }

    return (
        <span
            role="group"
            aria-label={`Avoid ${foodName} in future meals?`}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold"
        >
            <button
                type="button"
                autoFocus
                onClick={() => {
                    setIsConfirming(false);
                    onAvoid();
                }}
                disabled={isDisabled}
                title="Avoid in future meals"
                className="h-6 cursor-pointer rounded-full px-2.5 text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
                Avoid
            </button>
            <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className="h-6 cursor-pointer rounded-full px-2.5 text-muted-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
                Cancel
            </button>
        </span>
    );
}

function DotSeparator() {
    return (
        <span aria-hidden="true" className="text-muted-foreground">
            ·
        </span>
    );
}

type MealFoodItemProps = {
    item: DashboardMealItem;
    isConsumed: boolean;
    isAvoided: boolean;
    isFavorite: boolean;
    isDisabled: boolean;
    onAvoidFood: (catalogFoodId: string) => void;
    onAllowFood: (catalogFoodId: string) => void;
    onToggleFavorite: (catalogFoodId: string) => void;
};

/** One food with its main macro's icon. An eaten meal's foods are fully muted. */
export function MealFoodItem({
    item,
    isConsumed,
    isAvoided,
    isFavorite,
    isDisabled,
    onAvoidFood,
    onAllowFood,
    onToggleFavorite,
}: MealFoodItemProps) {
    const { icon: Icon, textClassName } = FOOD_CATEGORY_DISPLAY[item.category];
    const { catalogFoodId } = item;

    return (
        <li className={`flex items-center gap-2 ${isConsumed ? "text-muted-foreground" : ""}`}>
            <Icon aria-hidden="true" size={16} className={`shrink-0 ${isConsumed ? "" : textClassName}`} />
            <span>
                {item.name} <DotSeparator />{" "}
                <span className="text-sm font-medium text-muted-foreground">{formatItemAmount(item)}</span>
            </span>
            {catalogFoodId && <DotSeparator />}
            {catalogFoodId && isAvoided && (
                <span className="inline-flex shrink-0 translate-y-0.5 items-center gap-1 text-xs font-semibold">
                    <span title="Avoided in future meals" className="text-danger">Avoided</span>
                    <button
                        type="button"
                        aria-label={`Allow ${item.name} in future meals again`}
                        title="Allow in future meals again"
                        onClick={() => onAllowFood(catalogFoodId)}
                        disabled={isDisabled}
                        className="h-6 cursor-pointer rounded-full px-2.5 text-muted-foreground hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Bring back
                    </button>
                </span>
            )}
            {catalogFoodId && !isAvoided && (
                // Letters sit below the middle of their line, so centered icons look too high without the nudge.
                <span className="inline-flex shrink-0 translate-y-0.5 items-center">
                    <FavoriteFoodButton
                        foodName={item.name}
                        isFavorite={isFavorite}
                        isDisabled={isDisabled}
                        onToggle={() => onToggleFavorite(catalogFoodId)}
                    />
                    <AvoidFoodControl foodName={item.name} isDisabled={isDisabled} onAvoid={() => onAvoidFood(catalogFoodId)} />
                </span>
            )}
        </li>
    );
}
