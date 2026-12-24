import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import { BanIcon, PersonStandingIcon, TargetIcon, UserRoundIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import AccountStep from "../wizard/step1_account/AccountStep";
import BodyStep from "../wizard/step2_body/BodyStep";
import GoalStep from "../wizard/step3_goal/GoalStep";
import EatingStyleStep from "../wizard/step4_eating_style/EatingStyleStep";
import FoodsStep from "../wizard/step5_foods/FoodsStep";
import BudgetStep from "../wizard/step6_budget/BudgetStep";
import type { SignUpFormStepsValues } from "../shared/models/SignUpFormStepsValues";

export type OnboardingStep = {
    /** The :step segment in /auth/sign-up/:step. */
    path: string;
    /** Short name for the stepper. */
    label: string;
    /** Heading and intro shown at the top of the panel. */
    title: string;
    description: string;
    /** Decorative icon beside the panel heading. */
    icon: LucideIcon;
    /** The step's fields, rendered in the panel's Outlet. */
    component: ComponentType;
    /** The part of the form this step fills in; Continue is blocked while it has errors. */
    formField: keyof SignUpFormStepsValues;
};

/** Sign-up wizard steps, in order (PRD FR-1). The single source of the step routes. */
export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
    {
        path: "account",
        label: "Account",
        title: "Create your account",
        description: "Start with the basics. Your plan is saved to this account once you finish the last step.",
        icon: UserRoundIcon,
        component: AccountStep,
        formField: "account",
    },
    {
        path: "body",
        label: "Your body",
        title: "About your body",
        description: "We use these to estimate how many calories you need each day.",
        icon: PersonStandingIcon,
        component: BodyStep,
        formField: "bodyMeasurements",
    },
    {
        path: "goal",
        label: "Goal & targets",
        title: "Your goal and daily targets",
        description: "Pick a goal, then set or confirm your daily calories and macros.",
        icon: TargetIcon,
        component: GoalStep,
        formField: "nutritionTargets",
    },
    {
        path: "eating-style",
        label: "Eating style",
        title: "How you like to eat",
        description: "Meals per day, your diet, and how much variety you want across the week.",
        icon: UtensilsIcon,
        component: EatingStyleStep,
        formField: "eatingStyle",
    },
    {
        path: "foods",
        label: "Foods to avoid",
        title: "Anything you don't eat?",
        description: "Everything that fits your diet is included. Tell us what to leave out.",
        icon: BanIcon,
        component: FoodsStep,
        formField: "foodsToAvoid",
    },
    {
        path: "budget",
        label: "Weekly budget",
        title: "Your weekly budget",
        description: "Every plan we build stays within this amount.",
        icon: WalletIcon,
        component: BudgetStep,
        formField: "weeklyBudget",
    },
];

export function onboardingStepUrl(step: number): string {
    return `/auth/sign-up/${ONBOARDING_STEPS[step].path}`;
}

/** Index of the step whose path is the :step param, or -1 for a missing or unknown one. */
export function onboardingStepIndex(stepParam: string | undefined): number {
    return ONBOARDING_STEPS.findIndex(({ path }) => path === stepParam);
}
