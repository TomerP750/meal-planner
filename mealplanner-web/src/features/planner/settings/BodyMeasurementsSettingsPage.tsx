import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { bodyMeasurementsSchema, type BodyMeasurementsDto, type UpdateBodyMeasurementsDto } from "@mealplanner/shared";
import { zodResolver } from "../../../shared/utils/zodResolver";
import { BodyMeasurementsFields } from "../shared/components/BodyMeasurementsFields";
import { SettingsSaveBar } from "./SettingsSaveBar";

const BODY_MEASUREMENTS_QUERY_KEY = ["body-measurements"];

// The shared field group reads its values at `bodyMeasurements`.
const bodyMeasurementsFormSchema = z.object({ bodyMeasurements: bodyMeasurementsSchema });
type BodyMeasurementsFormValues = { bodyMeasurements: BodyMeasurementsDto };

// TEMPORARY: stands in for GET api/body-measurements until the web app has a signed-in session.
const SAMPLE_BODY_MEASUREMENTS: BodyMeasurementsFormValues = {
    bodyMeasurements: { heightCm: 178, weightKg: 80, age: 30, activityLevel: "MODERATE", equationOption: "MALE" },
};

/** /settings/body: the details calorie estimates are worked out from. Saved apart from the planner settings. */
export default function BodyMeasurementsSettingsPage() {
    const queryClient = useQueryClient();

    const form = useForm<BodyMeasurementsFormValues>({
        defaultValues: SAMPLE_BODY_MEASUREMENTS,
        resolver: zodResolver(bodyMeasurementsFormSchema),
    });
    const { handleSubmit, reset, getValues, formState: { isDirty } } = form;

    // PATCH api/body-measurements, wired up once the web app has a session.
    const { mutate: sendData, isPending, isError } = useMutation<void, Error, UpdateBodyMeasurementsDto>({
        mutationFn: async () => { },
        onSuccess: () => {
            reset(getValues());
            queryClient.invalidateQueries({ queryKey: BODY_MEASUREMENTS_QUERY_KEY });
        },
    });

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
