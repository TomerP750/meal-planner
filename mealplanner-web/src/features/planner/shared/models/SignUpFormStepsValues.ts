import type { AccountDto, BodyMeasurementsDto, CreatePlannerSettingsDto, SignUpDto } from "@mealplanner/shared";

/**
 * The sign-up wizard's form. The planner settings sections sit at the top, not inside
 * `plannerSettings`, so the shared field groups use the same paths here and on the settings page.
 * `toSignUpDto` builds the request from it.
 */
export type SignUpFormStepsValues = CreatePlannerSettingsDto & {
    // Password confirmation is checked in the form only; it is never sent.
    account: AccountDto & { confirmPassword: string };
    bodyMeasurements: BodyMeasurementsDto;
};

/** Reshapes the wizard's form into the sign-up request: drops the confirmation and groups the planner settings. */
export function toSignUpDto({ account, bodyMeasurements, ...plannerSettings }: SignUpFormStepsValues): SignUpDto {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirmPassword, ...accountFields } = account;
    return { account: accountFields, bodyMeasurements, plannerSettings };
}
