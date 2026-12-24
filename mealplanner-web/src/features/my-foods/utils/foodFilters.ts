import type { CatalogFoodDto, PlannerSettingsDto } from "@mealplanner/shared";

export function fitsDiet(food: CatalogFoodDto, { eatingStyle }: PlannerSettingsDto): boolean {
    return food.dietTypes.includes(eatingStyle.dietType);
}

export function hasAvoidedAllergen(food: CatalogFoodDto, { foodsToAvoid }: PlannerSettingsDto): boolean {
    return food.allergens.some((allergen) => foodsToAvoid.allergens.includes(allergen));
}
