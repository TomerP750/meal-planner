import { useParams } from "react-router-dom";
import { ONBOARDING_STEPS, onboardingStepIndex } from "../constants/onboardingSteps";

/** Element of the /auth/sign-up/:step route: renders that step's fields. Unknown steps are redirected by PlannerWizardPage. */
export function OnboardingStepRoute() {
    const step = ONBOARDING_STEPS[onboardingStepIndex(useParams().step)];
    if (!step) {
        return null;
    }
    const StepComponent = step.component;
    return <StepComponent />;
}
