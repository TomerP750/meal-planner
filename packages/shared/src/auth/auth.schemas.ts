import { z } from 'zod';
import { accountSchema, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../account/account.schemas';
import { bodyMeasurementsSchema } from '../body-measurements/body-measurements.schemas';
import { budgetSchema } from '../budget/budget.schemas';
import { foodsToAvoidSchema } from '../foods/foods.schemas';
import { nutritionTargetsSchema } from '../nutrition-targets/nutrition-targets.schemas';
import { plannerSettingsSchema } from '../planner-settings/planner-settings.schemas';

// The single all-or-nothing sign-up submit (PRD FR-1): the web app keeps each
// wizard step's values until the end and sends them together; the API creates
// the user and every row in one transaction, or nothing.
export const signUpSchema = z.strictObject({
  account: accountSchema,
  bodyMeasurements: bodyMeasurementsSchema,
  nutritionTargets: nutritionTargetsSchema,
  plannerSettings: plannerSettingsSchema,
  foodsToAvoid: foodsToAvoidSchema,
  budget: budgetSchema,
});

export type SignUpDto = z.infer<typeof signUpSchema>;

// No minimum here: a password set under an older rule still signs in.
export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export type SignInDto = z.infer<typeof signInSchema>;

// Same password rules as sign-up. Password confirmation stays a web-only form check.
export const resetPasswordSchema = z.strictObject({
  token: z.string().min(1),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters` })
    .max(PASSWORD_MAX_LENGTH, { error: `Use at most ${PASSWORD_MAX_LENGTH} characters` }),
});

export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
