import { z } from "zod";
import { accountSchema, bodyMeasurementsSchema, signUpPlannerSettingsSchema, type SignUpDto } from "@mealplanner/shared";

// Password confirmation is checked in the form only; it is never sent.
const accountFormSchema = accountSchema
    .extend({ confirmPassword: z.string().min(1, { error: "Confirm your password" }) })
    .refine(({ password, confirmPassword }) => password === confirmPassword, {
        path: ["confirmPassword"],
        error: "The passwords don't match",
    });

/**
 * The sign-up wizard's form. The planner settings sections sit at the top, not inside
 * `plannerSettings`, so the shared field groups use the same paths here and on the settings page.
 * `toSignUpDto` builds the request from it.
 */
export const signUpFormSchema = signUpPlannerSettingsSchema.extend({
    account: accountFormSchema,
    bodyMeasurements: bodyMeasurementsSchema,
});

export type SignUpFormStepsValues = z.infer<typeof signUpFormSchema>;

/** Reshapes the wizard's form into the sign-up request: drops the confirmation and groups the planner settings. */
export function toSignUpDto({ account, bodyMeasurements, ...plannerSettings }: SignUpFormStepsValues): SignUpDto {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirmPassword, ...accountFields } = account;
    return { account: accountFields, bodyMeasurements, plannerSettings };
}
