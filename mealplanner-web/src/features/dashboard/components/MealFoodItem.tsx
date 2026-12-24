import { Ban } from "lucide-react";
import { useState } from "react";
import { FOOD_CATEGORY_DISPLAY } from "../constants/foodCategoryDisplay";
import type { DashboardMealItem } from "../types/dashboard";
import { formatItemAmount } from "../utils/mealText";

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

type MealFoodItemProps = {
    item: DashboardMealItem;
    isConsumed: boolean;
    isAvoided: boolean;
    isDisabled: boolean;
    onAvoidFood: (catalogFoodId: string) => void;
    onAllowFood: (catalogFoodId: string) => void;
};

/** One food with its main macro's icon. An eaten meal's foods are fully muted. */
export function MealFoodItem({
    item,
    isConsumed,
    isAvoided,
    isDisabled,
    onAvoidFood,
    onAllowFood,
}: MealFoodItemProps) {
    const { icon: Icon, textClassName } = FOOD_CATEGORY_DISPLAY[item.category];
    const { catalogFoodId } = item;

    return (
        <li className={`flex items-center gap-2 ${isConsumed ? "text-muted-foreground" : ""}`}>
            <Icon aria-hidden="true" size={16} className={`shrink-0 ${isConsumed ? "" : textClassName}`} />
            <span>
                {item.name}{" "}
                <span className="text-sm font-medium text-muted-foreground">{formatItemAmount(item)}</span>
            </span>
            {catalogFoodId && isAvoided && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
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
                <AvoidFoodControl foodName={item.name} isDisabled={isDisabled} onAvoid={() => onAvoidFood(catalogFoodId)} />
            )}
        </li>
    );
}
