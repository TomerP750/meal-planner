import { BanIcon, RefreshCwIcon, TargetIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { updatePlannerSettingsSchema, type UpdatePlannerSettingsDto } from "@mealplanner/shared";
import { zodResolver } from "../../../shared/utils/zodResolver";
import { DailyTargetsFields } from "../shared/components/DailyTargetsFields";
import { EatingStyleFields } from "../shared/components/EatingStyleFields";
import { EstimateTargetsOption } from "../shared/components/EstimateTargetsOption";
import { FoodsToAvoidFields } from "../shared/components/FoodsToAvoidFields";
import { GoalTypeField } from "../shared/components/GoalTypeField";
import { WeeklyBudgetField } from "../shared/components/WeeklyBudgetField";
import { AutoGenerateToggle } from "./AutoGenerateToggle";
import { SettingsSaveBar } from "./SettingsSaveBar";
import { SettingsSection } from "./SettingsSection";
import { SAMPLE_PLANNER_SETTINGS } from "./plannerSettingsForm";

const PLANNER_SETTINGS_QUERY_KEY = ["planner-settings"];

/** /settings/planner: edit what every weekly plan is built from. A save bar appears once something changed. */
export default function PlannerSettingsPage() {
    const queryClient = useQueryClient();

    const form = useForm<UpdatePlannerSettingsDto>({
        defaultValues: SAMPLE_PLANNER_SETTINGS,
        resolver: zodResolver(updatePlannerSettingsSchema),
    });
    const { handleSubmit, reset, formState: { isDirty } } = form;

    // PATCH api/planner/settings, wired up once the web app has a session.
    const { mutate: sendData, isPending, isError } = useMutation<void, Error, UpdatePlannerSettingsDto>({
        mutationFn: async () => { },
        onSuccess: (_data, savedSettings) => {
            reset(savedSettings);
            queryClient.invalidateQueries({ queryKey: PLANNER_SETTINGS_QUERY_KEY });
        },
    });

    return (
        <FormProvider {...form}>
            <form noValidate onSubmit={handleSubmit((values) => sendData(values))} className="flex w-full flex-col gap-6">
                <header className="flex flex-col gap-1.5">
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Planner settings</h1>
                    <p className="text-muted-foreground">
                        What every weekly plan is built from. Changes apply to the next plan you generate.
                    </p>
                </header>

                <SettingsSection
                    title="Goal and daily targets"
                    description="Your goal and the calories and macros each day of your plan aims for."
                    icon={TargetIcon}
                >
                    <div className="flex flex-col gap-8">
                        <GoalTypeField />
                        <EstimateTargetsOption />
                        <DailyTargetsFields />
                    </div>
                </SettingsSection>

                <SettingsSection
                    title="Eating style"
                    description="Meals per day, your diet, and how much variety you want across the week."
                    icon={UtensilsIcon}
                >
                    <EatingStyleFields />
                </SettingsSection>

                <SettingsSection
                    title="Foods to avoid"
                    description="Everything that fits your diet is included unless you leave it out here."
                    icon={BanIcon}
                >
                    <FoodsToAvoidFields />
                </SettingsSection>

                <SettingsSection title="Weekly budget" description="Every plan stays within this amount." icon={WalletIcon}>
                    <WeeklyBudgetField />
                </SettingsSection>

                <SettingsSection title="Automatic plans" description="Let us build each new week for you." icon={RefreshCwIcon}>
                    <AutoGenerateToggle />
                </SettingsSection>

                {isDirty && <SettingsSaveBar isPending={isPending} isError={isError} onDiscard={() => reset()} />}
            </form>
        </FormProvider>
    );
}
