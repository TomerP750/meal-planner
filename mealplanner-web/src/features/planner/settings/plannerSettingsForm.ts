import type { PlannerSettingsDto } from "@mealplanner/shared";

// TEMPORARY: stands in for GET api/planner/settings until the web app has a signed-in session.
export const SAMPLE_PLANNER_SETTINGS: PlannerSettingsDto = {
    nutritionTargets: { goalType: "MAINTAIN", targetKcal: 2600, proteinG: 180, carbsG: 240, fatG: 97 },
    eatingStyle: { mealsPerDay: 4, includeSnack: false, dietType: "OMNIVORE", varietyStyle: "MEAL_PREP" },
    foodsToAvoid: { allergens: [], catalogFoodIds: [] },
    weeklyBudget: "500",
    isAutoGenerateEnabled: false,
};
