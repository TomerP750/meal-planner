import type { CatalogFoodDto, PlannerSettingsDto } from "@mealplanner/shared";
import { useFavoriteFood } from "../../dashboard/hooks/useFavoriteFood";
import { fitsDiet, hasAvoidedAllergen } from "../utils/foodFilters";
import { FoodListCard } from "./FoodListCard";

type FavoriteFoodsSectionProps = {
    catalogFoods: CatalogFoodDto[];
    settings: PlannerSettingsDto;
};

export function FavoriteFoodsSection({ catalogFoods, settings }: FavoriteFoodsSectionProps) {
    const { addFavorite, removeFavorite, favoriteFoodIds, isFavoriteError, isSaving, isPlanBusy } = useFavoriteFood();

    const canBeInMeals = (food: CatalogFoodDto) => fitsDiet(food, settings) && !hasAvoidedAllergen(food, settings);
    const isFavorite = (food: CatalogFoodDto) => favoriteFoodIds.includes(food.id);

    const favoriteFoods = catalogFoods.filter(isFavorite);
    const unusedFavorites = favoriteFoods.filter((food) => !canBeInMeals(food));

    return (
        <FoodListCard
            title="Favorite foods"
            description="The planner tries to use these more often in your new meals."
            search={{
                label: "Add a favorite food",
                placeholder: "Add a favorite, e.g. salmon",
                foods: catalogFoods.filter((food) => canBeInMeals(food) && !isFavorite(food)),
                otherListFoodIds: settings.foodsToAvoid.catalogFoodIds,
                actionLabel: "Add",
                onSelect: addFavorite,
            }}
            foods={favoriteFoods}
            emptyText="No favorites yet. Search for a food you love."
            removeLabel="Remove favorite"
            onRemove={removeFavorite}
            errorText={isFavoriteError ? "Couldn't update your favorite foods. Try again." : undefined}
            isSaving={isSaving}
            isPlanBusy={isPlanBusy}
        >
            {unusedFavorites.length > 0 && (
                <p className="border-t border-divider pt-4 text-sm text-muted-foreground">
                    Not used in meals because of your diet or allergens:{" "}
                    <span className="font-semibold text-foreground">
                        {unusedFavorites.map((food) => food.name).join(", ")}
                    </span>
                </p>
            )}
        </FoodListCard>
    );
}
