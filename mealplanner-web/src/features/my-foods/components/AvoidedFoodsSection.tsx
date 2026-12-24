import { Link } from "react-router-dom";
import type { CatalogFoodDto, PlannerSettingsDto } from "@mealplanner/shared";
import { useAvoidFood } from "../../dashboard/hooks/useAvoidFood";
import { ALLERGEN_LABELS } from "../../planner/shared/constants/optionLabels";
import { fitsDiet, hasAvoidedAllergen } from "../utils/foodFilters";
import { FoodListCard } from "./FoodListCard";

type AvoidedFoodsSectionProps = {
    catalogFoods: CatalogFoodDto[];
    settings: PlannerSettingsDto;
};

export function AvoidedFoodsSection({ catalogFoods, settings }: AvoidedFoodsSectionProps) {
    const { avoidFood, allowFood, avoidedFoodIds, isAvoidError, isSaving, isPlanBusy } = useAvoidFood();

    const avoidedFoods = catalogFoods.filter((food) => avoidedFoodIds.includes(food.id));
    const otherDietFoods = catalogFoods.filter((food) => fitsDiet(food, settings) && !avoidedFoodIds.includes(food.id));
    const removedByAllergens = otherDietFoods.filter((food) => hasAvoidedAllergen(food, settings));

    return (
        <FoodListCard
            title="Avoided foods"
            description="These never appear in your new meals."
            search={{
                label: "Add a food to avoid",
                placeholder: "Add a food to avoid, e.g. walnuts",
                foods: otherDietFoods.filter((food) => !hasAvoidedAllergen(food, settings)),
                otherListFoodIds: settings.favoriteFoodIds,
                actionLabel: "Avoid",
                onSelect: avoidFood,
            }}
            foods={avoidedFoods}
            emptyText="You're not avoiding any single foods."
            removeLabel="Stop avoiding"
            onRemove={allowFood}
            errorText={isAvoidError ? "Couldn't update your foods to avoid. Try again." : undefined}
            isSaving={isSaving}
            isPlanBusy={isPlanBusy}
        >
            <p className="border-t border-divider pt-4 text-sm text-muted-foreground">
                {removedByAllergens.length > 0 && (
                    <>
                        Also left out because of your allergens (
                        {settings.foodsToAvoid.allergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", ")}):{" "}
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
        </FoodListCard>
    );
}
