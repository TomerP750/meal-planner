export type OnboardingStep = {
    /** Child route under /auth/sign-up; must match the step routes in app/router/Routing.tsx. */
    path: string;
    /** Short name for the stepper. */
    label: string;
    /** Heading and intro shown at the top of the panel. */
    title: string;
    description: string;
};

/** Sign-up wizard steps, in order (PRD FR-1). */
export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
    {
        path: "account",
        label: "Account",
        title: "Create your account",
        description: "Start with the basics. Your plan is saved to this account once you finish the last step.",
    },
    {
        path: "body",
        label: "Your body",
        title: "About your body",
        description: "We use these to estimate how many calories you need each day.",
    },
    {
        path: "goal",
        label: "Goal & targets",
        title: "Your goal and daily targets",
        description: "Pick a goal, then set or confirm your daily calories and macros.",
    },
    {
        path: "eating-style",
        label: "Eating style",
        title: "How you like to eat",
        description: "Meals per day, your diet, and how much variety you want across the week.",
    },
    {
        path: "foods",
        label: "My foods",
        title: "Foods you buy",
        description: "Choose the foods to plan with and what you pay for them.",
    },
    {
        path: "budget",
        label: "Weekly budget",
        title: "Your weekly budget",
        description: "Every plan we build stays within this amount.",
    },
];

export function onboardingStepUrl(step: number): string {
    return `/auth/sign-up/${ONBOARDING_STEPS[step].path}`;
}

/** Index of the step a /auth/sign-up/<step> pathname shows, or -1 for none. */
export function onboardingStepIndex(pathname: string): number {
    const segment = pathname.split("/").filter(Boolean).at(-1);
    return ONBOARDING_STEPS.findIndex(({ path }) => path === segment);
}
