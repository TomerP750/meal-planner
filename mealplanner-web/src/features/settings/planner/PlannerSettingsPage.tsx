import { BanIcon, TargetIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { updatePlannerSettingsSchema, type PlannerSettingsDto, type UpdatePlannerSettingsDto } from "@mealplanner/shared";
import { zodResolver } from "../../../shared/utils/zodResolver";
import plannerService from "../../planner/api/plannerService";
import { BODY_MEASUREMENTS_QUERY_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../planner/constants/queryKeys";
import { DailyTargetsFields } from "../../planner/shared/components/DailyTargetsFields";
import { EatingStyleFields } from "../../planner/shared/components/EatingStyleFields";
import { EstimateTargetsOption } from "../../planner/shared/components/EstimateTargetsOption";
import { FoodsToAvoidFields } from "../../planner/shared/components/FoodsToAvoidFields";
import { GoalTypeField } from "../../planner/shared/components/GoalTypeField";
import { WeeklyBudgetField } from "../../planner/shared/components/WeeklyBudgetField";
import { SettingsSaveBar } from "../shared/components/SettingsSaveBar";
import { SettingsLoadError, SettingsPageSkeleton } from "../shared/components/SettingsPageStatus";
import { SettingsSection } from "../shared/components/SettingsSection";

// Without the favorite foods: they have their own endpoints, and the update schema refuses them.
function toFormValues({
    nutritionTargets,
    eatingStyle,
    foodsToAvoid,
    weeklyBudget,
    isAutoGenerateEnabled,
}: PlannerSettingsDto): UpdatePlannerSettingsDto {
    return { nutritionTargets, eatingStyle, foodsToAvoid, weeklyBudget, isAutoGenerateEnabled };
}

/** /settings/planner: edit what every weekly plan is built from. A save bar appears once something changed. */
export default function PlannerSettingsPage() {
    const queryClient = useQueryClient();

    const settingsQuery = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });
    // The estimate is worked out from the saved body measurements (their own tab).
    const { data: bodyMeasurements } = useQuery({
        queryKey: BODY_MEASUREMENTS_QUERY_KEY,
        queryFn: plannerService.getBodyMeasurements,
    });

    const form = useForm<UpdatePlannerSettingsDto>({
        values: settingsQuery.data && toFormValues(settingsQuery.data),
        resolver: zodResolver(updatePlannerSettingsSchema),
    });
    
    const { handleSubmit, reset, formState: { isDirty } } = form;

    const { mutate: sendData, isPending, isError } = useMutation<PlannerSettingsDto, Error, UpdatePlannerSettingsDto>({
        mutationFn: plannerService.updatePlannerSettings,
        onSuccess: (savedSettings) => {
            reset(toFormValues(savedSettings));
            queryClient.invalidateQueries({ queryKey: PLANNER_SETTINGS_QUERY_KEY });
        },
    });

    if (settingsQuery.isPending) return <SettingsPageSkeleton />;
    if (settingsQuery.isError) return <SettingsLoadError />;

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
                        <EstimateTargetsOption bodyMeasurements={bodyMeasurements} />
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

                {isDirty && <SettingsSaveBar isPending={isPending} isError={isError} onDiscard={() => reset()} />}
            </form>
        </FormProvider>
    );
}
