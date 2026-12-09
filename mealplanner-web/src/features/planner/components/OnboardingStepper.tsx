import { CheckIcon } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { ONBOARDING_STEPS, onboardingStepIndex, onboardingStepUrl } from "../constants/onboardingSteps";
import type { OnboardingStep } from "../constants/onboardingSteps";

type StepState = "complete" | "current" | "upcoming";

// Current is the only filled circle; done steps are outlined in primary with a check; upcoming are neutral.
const circleClassName: Record<StepState, string> = {
    complete: "border-primary bg-surface text-primary",
    current: "border-primary bg-primary text-primary-foreground",
    upcoming: "border-divider bg-surface text-muted-foreground",
};

const labelClassName: Record<StepState, string> = {
    complete: "text-foreground group-hover:text-primary",
    current: "font-semibold text-foreground",
    upcoming: "text-muted-foreground",
};

function StepContent({ step, index, state }: { step: OnboardingStep; index: number; state: StepState }) {
    return (
        <>
            <span
                className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${circleClassName[state]}`}
            >
                {state === "complete" ? <CheckIcon aria-hidden="true" size={14} strokeWidth={2.5} /> : index + 1}
            </span>
            <span className={`text-sm ${labelClassName[state]}`}>{step.label}</span>
            {state === "complete" && <span className="sr-only">(completed)</span>}
        </>
    );
}

/** Sign-up progress, read from the URL: a segmented bar on small screens, a vertical step list from lg up. */
export function OnboardingStepper() {
    const currentIndex = Math.max(onboardingStepIndex(useLocation().pathname), 0);
    const total = ONBOARDING_STEPS.length;

    return (
        <nav aria-label="Sign-up progress" className="w-full">
            {/* Small screens: current label, step count and a segmented progress bar. */}
            <div className="flex flex-col gap-2.5 lg:hidden">
                <p className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-foreground">{ONBOARDING_STEPS[currentIndex].label}</span>
                    <span className="text-muted-foreground">
                        Step {currentIndex + 1} of {total}
                    </span>
                </p>
                <div aria-hidden="true" className="flex gap-1.5">
                    {ONBOARDING_STEPS.map((step, index) => (
                        <span
                            key={step.path}
                            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${index <= currentIndex ? "bg-primary" : "bg-divider"}`}
                        />
                    ))}
                </div>
            </div>

            {/* lg and up: vertical list with connectors. The current and earlier steps are links; NavLink marks the current one. */}
            <ol className="hidden flex-col lg:flex">
                {ONBOARDING_STEPS.map((step, index) => (
                    <li key={step.path} className="relative pb-7 last:pb-0">
                        {index < total - 1 && (
                            <span
                                aria-hidden="true"
                                className={`absolute top-7 -bottom-0 left-3.5 w-px -translate-x-1/2 ${index < currentIndex ? "bg-primary" : "bg-divider"}`}
                            />
                        )}
                        {index <= currentIndex ? (
                            <NavLink
                                to={onboardingStepUrl(index)}
                                className="group flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                            >
                                {({ isActive }) => (
                                    <StepContent step={step} index={index} state={isActive ? "current" : "complete"} />
                                )}
                            </NavLink>
                        ) : (
                            <div className="flex items-center gap-3">
                                <StepContent step={step} index={index} state="upcoming" />
                            </div>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}
