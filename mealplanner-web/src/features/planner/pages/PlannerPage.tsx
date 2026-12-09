import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthLogo } from "../../auth/components/AuthLogo";
import { OnboardingPanel } from "../components/OnboardingPanel";
import { OnboardingStepper } from "../components/OnboardingStepper";
import { ONBOARDING_STEPS, onboardingStepIndex, onboardingStepUrl } from "../constants/onboardingSteps";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

/**
 * Sign-up wizard layout: one form around every step route (/auth/sign-up/account ... /auth/sign-up/budget).
 * Steps read it with useFormContext. Leaving the wizard resets the form.
 */
export default function PlannerPage() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [furthestStep, setFurthestStep] = useState(0);
    const { handleSubmit, ...form } = useForm<OnboardingFormValues>({
        defaultValues: {
            account: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
        },
    });

    const step = onboardingStepIndex(pathname);

    // The URL is user input: no step, or one not reached yet (e.g. after a refresh, which resets
    // the form), goes to the furthest step reached.
    if (step === -1 || step > furthestStep) {
        return <Navigate to={onboardingStepUrl(furthestStep)} replace />;
    }

    const onSubmit = () => {
        const next = step + 1;
        if (next === ONBOARDING_STEPS.length) {
            // Sending to the API is wired up with the budget step.
            return;
        }
        setFurthestStep((current) => Math.max(current, next));
        navigate(onboardingStepUrl(next));
    };

    return (
        <FormProvider handleSubmit={handleSubmit} {...form}>
            <div className="grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
                {/* AuthLayout has no navbar, so the wizard shows the logo above its progress. */}
                <div className="flex flex-col items-center gap-6 lg:sticky lg:top-12 lg:items-start lg:gap-10 lg:self-start">
                    <AuthLogo />
                    <OnboardingStepper />
                </div>
                <form noValidate onSubmit={handleSubmit(onSubmit)}>
                    <OnboardingPanel />
                </form>
            </div>
        </FormProvider>
    );
}
