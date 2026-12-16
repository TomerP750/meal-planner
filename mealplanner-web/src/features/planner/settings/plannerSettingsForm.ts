import { z } from "zod";
import {
    bodyMeasurementsSchema,
    foodsToAvoidSchema,
    nutritionTargetsSchema,
    plannerSettingsSchema,
} from "@mealplanner/shared";

/**
 * The planner settings page's form. It keeps the sign-up field names (bodyMeasurements.*,
 * nutritionTargets.*, plannerSettings.*, foodsToAvoid.*) so the wizard's step components work in it
 * unchanged. Body measurements are saved apart (PATCH api/planner/body-measurements); they are here so
 * the calorie estimate can use the values being edited.
 */
export const plannerSettingsFormSchema = z.strictObject({
    bodyMeasurements: bodyMeasurementsSchema,
    nutritionTargets: nutritionTargetsSchema,
    plannerSettings: plannerSettingsSchema,
    foodsToAvoid: foodsToAvoidSchema,
    isAutoGenerateEnabled: z.boolean(),
});

export type PlannerSettingsFormValues = z.infer<typeof plannerSettingsFormSchema>;

// TEMPORARY: stands in for GET api/planner/settings and GET api/planner/body-measurements until the
// web app has a signed-in session.
export const SAMPLE_PLANNER_SETTINGS: PlannerSettingsFormValues = {
    bodyMeasurements: { heightCm: 178, weightKg: 82, age: 30, activityLevel: "MODERATE", equationOption: "MALE" },
    nutritionTargets: { goalType: "MAINTAIN", targetKcal: 2600, proteinG: 180, carbsG: 240, fatG: 97 },
    plannerSettings: {
        mealsPerDay: 4,
        includeSnack: false,
        dietType: "OMNIVORE",
        varietyStyle: "MEAL_PREP",
        weeklyBudget: "500",
    },
    foodsToAvoid: { allergens: [], catalogFoodIds: [] },
    isAutoGenerateEnabled: false,
};
