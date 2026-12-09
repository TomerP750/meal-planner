import { z } from 'zod';
import { accountSchema } from '../account/account.schemas';
import { bodyMeasurementsSchema } from '../body-measurements/body-measurements.schemas';
import { budgetSchema } from '../budget/budget.schemas';
import { foodsToAvoidSchema } from '../foods/foods.schemas';
import { nutritionTargetsSchema } from '../nutrition-targets/nutrition-targets.schemas';
import { plannerSettingsSchema } from '../planner-settings/planner-settings.schemas';

// The single all-or-nothing onboarding submit (PRD FR-1): the web app keeps
// each step's values until the end and sends them together; the API creates
// the user and every row in one transaction, or nothing.
export const onboardingSubmitSchema = z.strictObject({
  account: accountSchema,
  bodyMeasurements: bodyMeasurementsSchema,
  nutritionTargets: nutritionTargetsSchema,
  plannerSettings: plannerSettingsSchema,
  foodsToAvoid: foodsToAvoidSchema,
  budget: budgetSchema,
});

export type OnboardingSubmitInput = z.infer<typeof onboardingSubmitSchema>;
