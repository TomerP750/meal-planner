import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { bodyMeasurementsSchema, type BodyMeasurementsDto, type UpdateBodyMeasurementsDto } from "@mealplanner/shared";
import { zodResolver } from "../../../shared/utils/zodResolver";
import plannerService from "../../planner/api/plannerService";
import { BODY_MEASUREMENTS_QUERY_KEY } from "../../planner/constants/queryKeys";
import { BodyMeasurementsFields } from "../../planner/shared/components/BodyMeasurementsFields";
import { SettingsLoadError, SettingsPageSkeleton } from "../shared/components/SettingsPageStatus";
import { SettingsSaveBar } from "../shared/components/SettingsSaveBar";

// The shared field group reads its values at `bodyMeasurements`.
const bodyMeasurementsFormSchema = z.object({ bodyMeasurements: bodyMeasurementsSchema });
type BodyMeasurementsFormValues = { bodyMeasurements: BodyMeasurementsDto };

/** /settings/body: the details calorie estimates are worked out from. Saved apart from the planner settings. */
export default function BodyMeasurementsSettingsPage() {
    const queryClient = useQueryClient();

    const bodyQuery = useQuery({
        queryKey: BODY_MEASUREMENTS_QUERY_KEY,
        queryFn: plannerService.getBodyMeasurements,
    });

    const form = useForm<BodyMeasurementsFormValues>({
        // Fills the form once the measurements arrive, and again after each save.
        values: bodyQuery.data ? { bodyMeasurements: bodyQuery.data } : undefined,
        resolver: zodResolver(bodyMeasurementsFormSchema),
    });
    const { handleSubmit, reset, formState: { isDirty } } = form;

    const { mutate: sendData, isPending, isError } = useMutation<BodyMeasurementsDto, Error, UpdateBodyMeasurementsDto>({
        mutationFn: plannerService.updateBodyMeasurements,
        onSuccess: (savedMeasurements) => {
            reset({ bodyMeasurements: savedMeasurements });
            queryClient.invalidateQueries({ queryKey: BODY_MEASUREMENTS_QUERY_KEY });
        },
    });

    if (bodyQuery.isPending) return <SettingsPageSkeleton />;
    if (bodyQuery.isError) return <SettingsLoadError />;

    return (
        <FormProvider {...form}>
            <form
                noValidate
                onSubmit={handleSubmit((values) => sendData(values.bodyMeasurements))}
                className="flex w-full flex-col gap-6"
            >
                <header className="flex flex-col gap-1.5">
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">Body measurements</h1>
                    <p className="text-muted-foreground">Used to estimate your daily calories.</p>
                </header>

                <section className="rounded-2xl bg-surface p-5 shadow-card sm:p-6">
                    <BodyMeasurementsFields />
                </section>

                {isDirty && <SettingsSaveBar isPending={isPending} isError={isError} onDiscard={() => reset()} />}
            </form>
        </FormProvider>
    );
}
