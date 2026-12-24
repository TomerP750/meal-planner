import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import type { SignUpDto } from "@mealplanner/shared";
import { useAuth } from "../../auth/context/AuthContext";
import { AuthLogo } from "../../auth/components/AuthLogo";
import { LoadingPage } from "../../../pages/LoadingPage/LoadingPage";
import { OnboardingPanel } from "../components/OnboardingPanel";
import { OnboardingStepper } from "../components/OnboardingStepper";
import { ONBOARDING_STEPS, onboardingStepIndex, onboardingStepUrl } from "../constants/onboardingSteps";
import { toSignUpDto, type SignUpFormStepsValues } from "../shared/models/SignUpFormStepsValues";
import { createSignUpStepResolver } from "./signUpStepResolver";

/**
 * Sign-up wizard layout: one form around every step route (/auth/sign-up/account ... /auth/sign-up/budget).
 * Steps read it with useFormContext. Leaving the wizard resets the form.
 */
export default function PlannerWizardPage() {
    const navigate = useNavigate();
    const params = useParams();
    const { signUp } = useAuth();
    const [furthestStep, setFurthestStep] = useState(0);
    const [rejectedStep, setRejectedStep] = useState<number>();
    const step = onboardingStepIndex(params.step);
    const { handleSubmit, ...form } = useForm<SignUpFormStepsValues>({
        resolver: createSignUpStepResolver(step),
        // Errors update while typing only on a step whose Continue was rejected, not on a freshly opened one.
        reValidateMode: rejectedStep === step ? "onChange" : "onSubmit",
        defaultValues: {
            account: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
            eatingStyle: { mealsPerDay: 3, includeSnack: false },
            // Nothing is avoided until the user says so (step 5).
            foodsToAvoid: { allergens: [], catalogFoodIds: [] },
            // Off unless the user turns it on (step 6).
            isAutoGenerateEnabled: false,
        },
    });

    // The last step sends the account, body measurements and planner settings together,
    // and signs the new user in (useAuth stores the token and the user). No navigation here:
    // once signed in, GuestRoute sends the user to the dashboard.
    const {
        mutateAsync: sendSignUp,
        isPending: isCreatingAccount,
        isError: isSignUpError,
    } = useMutation<void, Error, SignUpDto>({
        mutationFn: signUp,
    });

    // The URL is user input: no step, or one not reached yet (e.g. after a refresh, which resets
    // the form), goes to the furthest step reached.
    if (step === -1 || step > furthestStep) {
        return <Navigate to={onboardingStepUrl(furthestStep)} replace />;
    }

    const onSubmit = async (values: SignUpFormStepsValues) => {
        const next = step + 1;
        if (next === ONBOARDING_STEPS.length) {
            // Awaited so the form's isSubmitting (the panel's button spinner) covers the request.
            // A failure is shown through isSignUpError above, so it isn't rethrown here.
            await sendSignUp(toSignUpDto(values)).catch(() => undefined);
            return;
        }
        setFurthestStep((current) => Math.max(current, next));
        navigate(onboardingStepUrl(next));
    };

    const onInvalid = (errors: FieldErrors<SignUpFormStepsValues>) => {
        // An earlier step can be the invalid one: the user went back, broke it, and returned with the browser's Forward.
        const firstInvalidStep = ONBOARDING_STEPS.findIndex(({ formField }) => errors[formField]);
        setRejectedStep(firstInvalidStep);
        if (firstInvalidStep !== step) {
            navigate(onboardingStepUrl(firstInvalidStep));
        }
    };

    return (
        <FormProvider handleSubmit={handleSubmit} {...form}>
            {/* Covers the wizard while the account is created. The form stays mounted underneath,
                so a failed sign-up keeps everything the user typed. */}
            {isCreatingAccount && <LoadingPage message="Creating your account…" />}
            {/* Fixed height (the viewport minus AuthLayout's padding, capped on tall screens): the page never
                scrolls; the step's fields scroll inside the panel. */}
            <div className="flex h-[min(52rem,calc(100dvh-6rem))] w-full max-w-5xl flex-col gap-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-12">
                {/* AuthLayout has no navbar, so the wizard shows the logo above its progress. */}
                <div className="flex shrink-0 flex-col items-center gap-6 lg:items-start lg:gap-10">
                    <AuthLogo />
                    <OnboardingStepper />
                </div>
                <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="flex min-h-0 flex-1 flex-col gap-3">
                    {isSignUpError && (
                        <p role="alert" className="rounded-xl bg-danger-surface p-3 text-sm font-medium text-danger">
                            Your account couldn't be created. Please try again.
                        </p>
                    )}
                    <OnboardingPanel />
                </form>
            </div>
        </FormProvider>
    );
}
