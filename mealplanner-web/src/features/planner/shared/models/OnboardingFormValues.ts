import type { OnboardingSubmitInput } from "@mealplanner/shared";

/** The sign-up wizard's form: the onboarding submit plus the web-only password confirmation. */
export type OnboardingFormValues = OnboardingSubmitInput & {
    account: { confirmPassword: string };
};
