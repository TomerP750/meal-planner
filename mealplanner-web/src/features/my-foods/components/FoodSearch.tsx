import { useState } from "react";
import { ArrowLeftRightIcon, PlusIcon, SearchIcon } from "lucide-react";
import type { CatalogFoodDto } from "@mealplanner/shared";
import { Input } from "../../../shared/ui/Input/Input";

const MAX_RESULTS = 6;

export type FoodSearchProps = {
    label: string;
    placeholder: string;
    /** The foods that can still be added. */
    foods: CatalogFoodDto[];
    /** Foods on the other list: picking one moves it here. */
    otherListFoodIds: string[];
    actionLabel: string;
    isDisabled: boolean;
    onSelect: (foodId: string) => void;
};

export function FoodSearch({
    label,
    placeholder,
    foods,
    otherListFoodIds,
    actionLabel,
    isDisabled,
    onSelect,
}: FoodSearchProps) {
    const [query, setQuery] = useState("");

    const search = query.trim().toLowerCase();
    const results = search ? foods.filter((food) => food.name.toLowerCase().includes(search)).slice(0, MAX_RESULTS) : [];

    function selectFood(foodId: string) {
        onSelect(foodId);
        setQuery("");
    }

    return (
        <div>
            <Input
                label={label}
                type="search"
                icon={SearchIcon}
                autoComplete="off"
                placeholder={placeholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="[&>label]:sr-only"
            />

            {search && (
                <ul
                    aria-label="Matching foods"
                    className="mt-2 flex flex-col divide-y divide-divider overflow-hidden rounded-xl border border-divider bg-surface"
                >
                    {results.length === 0 && (
                        <li className="px-4 py-3 text-sm text-muted-foreground">No other foods match "{query.trim()}".</li>
                    )}
                    {results.map((food) => {
                        const isOnOtherList = otherListFoodIds.includes(food.id);
                        const ActionIcon = isOnOtherList ? ArrowLeftRightIcon : PlusIcon;

                        return (
                            <li key={food.id}>
                                <button
                                    type="button"
                                    onClick={() => selectFood(food.id)}
                                    disabled={isDisabled}
                                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-foreground hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed"
                                >
                                    {food.name}
                                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
                                        <ActionIcon aria-hidden="true" size={14} />
                                        {isOnOtherList ? "Move here" : actionLabel}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
