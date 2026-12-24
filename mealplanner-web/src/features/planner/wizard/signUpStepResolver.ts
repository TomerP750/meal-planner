import type { FieldErrors, Resolver } from "react-hook-form";
import { zodResolver } from "../../../shared/utils/zodResolver";
import { ONBOARDING_STEPS } from "../constants/onboardingSteps";
import { signUpFormSchema, type SignUpFormStepsValues } from "../shared/models/SignUpFormStepsValues";

const validateWholeForm = zodResolver(signUpFormSchema);

/** Validates the wizard's form up to and including `step`, ignoring the steps the user hasn't reached. */
export function createSignUpStepResolver(
    step: number,
): Resolver<SignUpFormStepsValues, unknown, SignUpFormStepsValues> {
    const reachedSteps = ONBOARDING_STEPS.slice(0, step + 1);

    return async (values, context, options) => {
        const result = await validateWholeForm(values, context, options);

        const reachedErrors: FieldErrors<SignUpFormStepsValues> = Object.fromEntries(
            reachedSteps
                .filter(({ formField }) => result.errors[formField])
                .map(({ formField }) => [formField, result.errors[formField]]),
        );
        if (Object.keys(reachedErrors).length > 0) {
            return { values: {}, errors: reachedErrors };
        }

        const isWholeFormValid = Object.keys(result.errors).length === 0;
        return isWholeFormValid ? result : { values, errors: {} };
    };
}
