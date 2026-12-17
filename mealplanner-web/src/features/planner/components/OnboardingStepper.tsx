import { CheckIcon } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ONBOARDING_STEPS } from "../constants/onboardingSteps";

type StepState = "done" | "current" | "upcoming";

const circleClassName: Record<StepState, string> = {
    done: "border-primary bg-surface text-primary",
    current: "border-primary bg-primary text-primary-foreground",
    upcoming: "border-divider bg-surface text-muted-foreground",
};

const labelClassName: Record<StepState, string> = {
    done: "text-foreground hover:text-primary",
    current: "font-semibold text-foreground",
    upcoming: "pointer-events-none text-muted-foreground",
};

/**
 * Sign-up progress from the :step param. PlannerWizardPage redirects a missing or unknown step before this renders,
 * so the param is always a valid step here.
 */
export function OnboardingStepper() {
    const { step: currentPath } = useParams();
    const currentIndex = ONBOARDING_STEPS.findIndex(({ path }) => path === currentPath);

    return (
        <nav aria-label="Sign-up progress" className="w-full">
            {/* Small screens: current label, step count and a segmented progress bar. */}
            <div className="flex flex-col gap-2.5 lg:hidden">
                <p className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-foreground">{ONBOARDING_STEPS[currentIndex].label}</span>
                    <span className="text-muted-foreground">
                        Step {currentIndex + 1} of {ONBOARDING_STEPS.length}
                    </span>
                </p>
                <div aria-hidden="true" className="flex gap-1.5">
                    {ONBOARDING_STEPS.map(({ path }, index) => (
                        <span
                            key={path}
                            className={`h-1.5 flex-1 rounded-full ${index <= currentIndex ? "bg-primary" : "bg-divider"}`}
                        />
                    ))}
                </div>
            </div>

            {/* lg and up: vertical list. Links are relative to /auth/sign-up; later steps are not clickable. */}
            <ol className="hidden flex-col lg:flex">
                {ONBOARDING_STEPS.map(({ path, label }, index) => {
                    const state: StepState =
                        path === currentPath ? "current" : index < currentIndex ? "done" : "upcoming";

                    return (
                        <li key={path} className="relative pb-7 last:pb-0">
                            {/* Connector to the next step; the last step has none. */}
                            {index < ONBOARDING_STEPS.length - 1 && (
                                <span
                                    aria-hidden="true"
                                    className={`absolute top-7 bottom-0 left-3.5 w-px -translate-x-1/2 ${index < currentIndex ? "bg-primary" : "bg-divider"}`}
                                />
                            )}
                            <Link
                                to={path}
                                aria-current={state === "current" ? "step" : undefined}
                                aria-disabled={state === "upcoming" || undefined}
                                tabIndex={state === "upcoming" ? -1 : undefined}
                                className={`flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring ${labelClassName[state]}`}
                            >
                                <span
                                    className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${circleClassName[state]}`}
                                >
                                    {state === "done" ? <CheckIcon aria-hidden="true" size={14} strokeWidth={2.5} /> : index + 1}
                                </span>
                                <span className="text-sm">{label}</span>
                                {state === "done" && <span className="sr-only">(completed)</span>}
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
