import type { PlannerSettingsWithFoods } from './dto/planner-settings.dto';
import type { PlannerSettingsDto } from './planner-settings.schemas';

// Groups the row's columns into the settings sections.
export function toPlannerSettingsDto({
  goalType,
  targetKcal,
  proteinG,
  carbsG,
  fatG,
  mealsPerDay,
  includeSnack,
  dietType,
  varietyStyle,
  avoidedAllergens,
  avoidedCatalogFoods,
  favoriteCatalogFoods,
  weeklyBudget,
  isAutoGenerateEnabled,
}: PlannerSettingsWithFoods): PlannerSettingsDto {
  return {
    nutritionTargets: { goalType, targetKcal, proteinG, carbsG, fatG },
    eatingStyle: { mealsPerDay, includeSnack, dietType, varietyStyle },
    foodsToAvoid: {
      allergens: avoidedAllergens,
      catalogFoodIds: avoidedCatalogFoods.map(({ id }) => id),
    },
    favoriteFoodIds: favoriteCatalogFoods.map(({ id }) => id),
    // Money leaves the API as a decimal string so no precision is lost.
    weeklyBudget: weeklyBudget.toString(),
    isAutoGenerateEnabled,
  };
}
