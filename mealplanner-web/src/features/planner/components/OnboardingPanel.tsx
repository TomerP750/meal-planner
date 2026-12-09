import { useEffect, useId, useRef } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { useFormState } from "react-hook-form";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../../shared/ui/Button/Button";
import { AuthSwitchLink } from "../../auth/components/AuthSwitchLink";
import { ONBOARDING_STEPS, onboardingStepIndex, onboardingStepUrl } from "../constants/onboardingSteps";

/** The wizard's right panel: the same card, heading and Back / Continue on every step; the step's fields render in the Outlet. */
export function OnboardingPanel() {
    const navigate = useNavigate();
    const step = Math.max(onboardingStepIndex(useLocation().pathname), 0);
    const { title, description } = ONBOARDING_STEPS[step];
    const isLastStep = step === ONBOARDING_STEPS.length - 1;
    const { isSubmitting } = useFormState();
    const titleId = useId();
    const headingRef = useRef<HTMLHeadingElement>(null);

    // Move focus (and scroll) to the heading on each new step so every user starts at the top.
    useEffect(() => {
        headingRef.current?.focus();
    }, [step]);

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-col rounded-2xl border border-divider bg-surface p-5 shadow-card sm:p-8"
        >
            <header className="flex flex-col gap-2">
                <p className="text-xs font-semibold tracking-widest text-primary uppercase">
                    Step {step + 1} of {ONBOARDING_STEPS.length}
                </p>
                <h1
                    id={titleId}
                    ref={headingRef}
                    tabIndex={-1}
                    className="scroll-mt-12 text-2xl leading-tight font-bold tracking-tight text-balance focus:outline-none sm:text-[1.75rem]"
                >
                    {title}
                </h1>
                <p className="max-w-prose text-sm leading-6 text-pretty text-muted-foreground">{description}</p>
            </header>

            <div className="mt-8">
                <Outlet />
            </div>

            <footer className="mt-8 flex flex-col-reverse items-stretch gap-4 border-t border-divider pt-6 sm:flex-row sm:items-center sm:justify-between">
                {step > 0 ? (
                    <Button variant="secondary" onClick={() => navigate(onboardingStepUrl(step - 1))}>
                        <ArrowLeftIcon aria-hidden="true" size={18} />
                        Back
                    </Button>
                ) : (
                    <AuthSwitchLink
                        prompt="Already have an account?"
                        to="/auth/sign-in"
                        label="Sign in"
                        className="text-center sm:text-left"
                    />
                )}

                <Button type="submit" variant="gradient" isLoading={isSubmitting} className="sm:min-w-40">
                    {isLastStep ? "Create account" : "Continue"}
                    {!isSubmitting && !isLastStep && <ArrowRightIcon aria-hidden="true" size={18} />}
                </Button>
            </footer>
        </section>
    );
}
