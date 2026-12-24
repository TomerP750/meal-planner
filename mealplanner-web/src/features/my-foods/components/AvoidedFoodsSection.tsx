import { BanIcon, XIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { CatalogFoodDto, PlannerSettingsDto } from "@mealplanner/shared";
import { FOOD_CATEGORY_DISPLAY } from "../../dashboard/constants/foodCategoryDisplay";
import { useAvoidFood } from "../../dashboard/hooks/useAvoidFood";
import { ALLERGEN_LABELS, FOOD_CATEGORY_LABELS } from "../../planner/shared/constants/optionLabels";
import { FoodSearch } from "./FoodSearch";

type AvoidedFoodRowProps = {
    food: CatalogFoodDto;
    isDisabled: boolean;
    onRemove: () => void;
};

function AvoidedFoodRow({ food, isDisabled, onRemove }: AvoidedFoodRowProps) {
    const { icon: Icon, textClassName } = FOOD_CATEGORY_DISPLAY[food.category];

    return (
        <li className="flex min-h-13 items-center gap-3 border-t border-divider">
            <Icon aria-hidden="true" size={18} className={`shrink-0 ${textClassName}`} />
            <span className="min-w-0 flex-1 font-semibold">{food.name}</span>
            <span className="text-sm text-muted-foreground">{FOOD_CATEGORY_LABELS[food.category]}</span>
            <button
                type="button"
                aria-label={`Stop avoiding ${food.name}`}
                title="Stop avoiding"
                onClick={onRemove}
                disabled={isDisabled}
                className="-mr-3 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-danger focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed motion-reduce:transition-none"
            >
                <XIcon aria-hidden="true" size={16} />
            </button>
        </li>
    );
}

type AvoidedFoodsSectionProps = {
    catalogFoods: CatalogFoodDto[];
    settings: PlannerSettingsDto;
};

export function AvoidedFoodsSection({ catalogFoods, settings }: AvoidedFoodsSectionProps) {
    const { avoidFood, allowFood, avoidedFoodIds, isAvoidError, isSaving, isPlanBusy } = useAvoidFood();
    const { dietType } = settings.eatingStyle;
    const avoidedAllergens = settings.foodsToAvoid.allergens;

    const avoidedFoods = catalogFoods.filter((food) => avoidedFoodIds.includes(food.id));
    const otherDietFoods = catalogFoods.filter(
        (food) => food.dietTypes.includes(dietType) && !avoidedFoodIds.includes(food.id),
    );
    const hasAvoidedAllergen = (food: CatalogFoodDto) =>
        food.allergens.some((allergen) => avoidedAllergens.includes(allergen));
    const removedByAllergens = otherDietFoods.filter(hasAvoidedAllergen);
    const availableFoods = otherDietFoods.filter((food) => !hasAvoidedAllergen(food));

    return (
        <section className="flex flex-col gap-4 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
            <header>
                <h2 className="flex items-center gap-2 text-xl font-bold">
                    <BanIcon aria-hidden="true" size={22} strokeWidth={1.75} className="shrink-0 text-danger" />
                    Avoided foods
                    <span className="text-sm font-medium text-muted-foreground">{avoidedFoods.length}</span>
                </h2>
                <p className="mt-1 text-muted-foreground">These never appear in your new meals.</p>
            </header>

            <FoodSearch
                label="Add a food to avoid"
                placeholder="Add a food to avoid, e.g. walnuts"
                foods={availableFoods}
                actionLabel="Avoid"
                isDisabled={isPlanBusy}
                onSelect={avoidFood}
            />

            {isAvoidError && (
                <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
                    Couldn't update your foods to avoid. Try again.
                </p>
            )}
            {isPlanBusy && !isSaving && (
                <p role="status" className="text-sm text-muted-foreground">
                    Your meal plan is being updated. You can change your foods when it's done.
                </p>
            )}

            {avoidedFoods.length === 0 ? (
                <p className="border-t border-divider pt-6 pb-2 text-center text-muted-foreground">
                    You're not avoiding any single foods.
                </p>
            ) : (
                <ul aria-label="Foods you avoid" className="grid gap-x-10 lg:grid-cols-2">
                    {avoidedFoods.map((food) => (
                        <AvoidedFoodRow
                            key={food.id}
                            food={food}
                            isDisabled={isPlanBusy}
                            onRemove={() => allowFood(food.id)}
                        />
                    ))}
                </ul>
            )}

            <p className="border-t border-divider pt-4 text-sm text-muted-foreground">
                {removedByAllergens.length > 0 && (
                    <>
                        Also left out because of your allergens (
                        {avoidedAllergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", ")}):{" "}
                        <span className="font-semibold text-foreground">
                            {removedByAllergens.map((food) => food.name).join(", ")}
                        </span>
                        .{" "}
                    </>
                )}
                <Link
                    to="/settings/planner"
                    className="font-semibold text-primary underline hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    Edit allergens
                </Link>
            </p>
        </section>
    );
}
