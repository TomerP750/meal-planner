import type { SignUpDto } from "@mealplanner/shared";

/** The sign-up wizard's form: the sign-up submit plus the web-only password confirmation. */
export type OnboardingFormValues = SignUpDto & {
    account: { confirmPassword: string };
};
