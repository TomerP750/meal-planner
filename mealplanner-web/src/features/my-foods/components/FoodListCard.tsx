import type { ReactNode } from "react";
import { XIcon } from "lucide-react";
import type { CatalogFoodDto } from "@mealplanner/shared";
import { FOOD_CATEGORY_DISPLAY } from "../../dashboard/constants/foodCategoryDisplay";
import { FOOD_CATEGORY_LABELS } from "../../planner/shared/constants/optionLabels";
import { FoodSearch, type FoodSearchProps } from "./FoodSearch";

type FoodRowProps = {
    food: CatalogFoodDto;
    removeLabel: string;
    isDisabled: boolean;
    onRemove: () => void;
};

function FoodRow({ food, removeLabel, isDisabled, onRemove }: FoodRowProps) {
    const { icon: Icon, textClassName } = FOOD_CATEGORY_DISPLAY[food.category];

    return (
        <li className="flex min-h-13 items-center gap-3 border-t border-divider">
            <Icon aria-hidden="true" size={18} className={`shrink-0 ${textClassName}`} />
            <span className="min-w-0 flex-1 font-semibold">{food.name}</span>
            <span className="text-sm text-muted-foreground">{FOOD_CATEGORY_LABELS[food.category]}</span>
            <button
                type="button"
                aria-label={`${removeLabel} ${food.name}`}
                title={removeLabel}
                onClick={onRemove}
                disabled={isDisabled}
                className="-mr-3 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-danger focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed motion-reduce:transition-none"
            >
                <XIcon aria-hidden="true" size={16} />
            </button>
        </li>
    );
}

type FoodListCardProps = {
    title: string;
    description: string;
    search: Omit<FoodSearchProps, "isDisabled">;
    foods: CatalogFoodDto[];
    emptyText: string;
    /** Read before the food's name, such as "Stop avoiding". */
    removeLabel: string;
    onRemove: (foodId: string) => void;
    /** Shown when the last change could not be saved. */
    errorText?: string;
    isSaving: boolean;
    isPlanBusy: boolean;
    /** Notes under the list. */
    children?: ReactNode;
};

/** One of the user's food lists: search to add, the foods, and a button to take each one off. */
export function FoodListCard({
    title,
    description,
    search,
    foods,
    emptyText,
    removeLabel,
    onRemove,
    errorText,
    isSaving,
    isPlanBusy,
    children,
}: FoodListCardProps) {
    return (
        <section aria-label={title} className="flex flex-col gap-4 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
            <p className="text-muted-foreground">{description}</p>

            <FoodSearch {...search} isDisabled={isPlanBusy} />

            {errorText && (
                <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
                    {errorText}
                </p>
            )}
            {isPlanBusy && !isSaving && (
                <p role="status" className="text-sm text-muted-foreground">
                    Your meal plan is being updated. You can change your foods when it's done.
                </p>
            )}

            {foods.length === 0 ? (
                <p className="border-t border-divider pt-6 pb-2 text-center text-muted-foreground">{emptyText}</p>
            ) : (
                <ul aria-label={title} className="grid gap-x-10 lg:grid-cols-2">
                    {foods.map((food) => (
                        <FoodRow
                            key={food.id}
                            food={food}
                            removeLabel={removeLabel}
                            isDisabled={isPlanBusy}
                            onRemove={() => onRemove(food.id)}
                        />
                    ))}
                </ul>
            )}

            {children}
        </section>
    );
}
