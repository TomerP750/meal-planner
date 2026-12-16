import { BanIcon, PersonStandingIcon, RefreshCwIcon, TargetIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "../../../shared/ui/Button/Button";
import { zodResolver } from "../../../shared/utils/zodResolver";
import BodyStep from "../step2_body/BodyStep";
import GoalStep from "../step3_goal/GoalStep";
import EatingStyleStep from "../step4_eating_style/EatingStyleStep";
import FoodsStep from "../step5_foods/FoodsStep";
import BudgetStep from "../step6_budget/BudgetStep";
import { AutoGenerateToggle } from "../settings/AutoGenerateToggle";
import { SettingsSection } from "../settings/SettingsSection";
import {
    plannerSettingsFormSchema,
    SAMPLE_PLANNER_SETTINGS,
    type PlannerSettingsFormValues,
} from "../settings/plannerSettingsForm";

/**
 * /settings/planner: edit what every weekly plan is built from, all on one page. Reuses the sign-up
 * wizard's step components as sections; a save bar appears once something changed.
 */
export default function PlannerSettingsPage() {
    const form = useForm<PlannerSettingsFormValues>({
        defaultValues: SAMPLE_PLANNER_SETTINGS,
        resolver: zodResolver(plannerSettingsFormSchema),
    });
    const {
        handleSubmit,
        reset,
        formState: { isDirty, isSubmitting },
    } = form;

    const saveSettings = (values: PlannerSettingsFormValues) => {
        // PATCH api/planner/settings (only the changed fields) is wired up once the web app has a
        // signed-in session. Until then, saving keeps the values on this page as the new baseline.
        reset(values);
    };

    return (
        <FormProvider {...form}>
            <form noValidate onSubmit={handleSubmit(saveSettings)} className="mx-auto flex w-full max-w-5xl flex-col gap-6">
                <header className="flex flex-col gap-1.5">
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Planner settings</h1>
                    <p className="text-muted-foreground">
                        What every weekly plan is built from. Changes apply to the next plan you generate.
                    </p>
                </header>

                <SettingsSection
                    title="Your body"
                    description="Used only to estimate your daily calories. Update it when your weight changes."
                    icon={PersonStandingIcon}
                >
                    <BodyStep />
                </SettingsSection>

                <SettingsSection
                    title="Goal and daily targets"
                    description="Your goal and the calories and macros each day of your plan aims for."
                    icon={TargetIcon}
                >
                    <GoalStep />
                </SettingsSection>

                <SettingsSection
                    title="Eating style"
                    description="Meals per day, your diet, and how much variety you want across the week."
                    icon={UtensilsIcon}
                >
                    <EatingStyleStep />
                </SettingsSection>

                <SettingsSection
                    title="Foods to avoid"
                    description="Everything that fits your diet is included unless you leave it out here."
                    icon={BanIcon}
                >
                    <FoodsStep />
                </SettingsSection>

                <SettingsSection
                    title="Weekly budget"
                    description="Every plan stays within this amount."
                    icon={WalletIcon}
                >
                    <BudgetStep />
                </SettingsSection>

                <SettingsSection
                    title="Automatic plans"
                    description="Let us build each new week for you."
                    icon={RefreshCwIcon}
                >
                    <AutoGenerateToggle />
                </SettingsSection>

                {/* Only while something changed: stays at the bottom of the screen so Save is always in reach. */}
                {isDirty && (
                    <div className="sticky bottom-4 z-30 flex flex-col gap-3 rounded-2xl border border-divider bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
                        <p role="status" className="text-sm font-medium text-foreground">
                            You have unsaved changes.
                        </p>
                        <div className="flex gap-3">
                            <Button variant="secondary" onClick={() => reset()} disabled={isSubmitting}>
                                Discard
                            </Button>
                            <Button type="submit" isLoading={isSubmitting}>
                                Save changes
                            </Button>
                        </div>
                    </div>
                )}
            </form>
        </FormProvider>
    );
}
