import { useFormContext, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { bodyMeasurementsSchema } from "@mealplanner/shared";
import { DailyTargetsFields } from "../../shared/components/DailyTargetsFields";
import { EstimateTargetsOption } from "../../shared/components/EstimateTargetsOption";
import { GoalTypeField } from "../../shared/components/GoalTypeField";
import { ACTIVITY_OPTIONS, EQUATION_LABELS } from "../../shared/constants/optionLabels";
import type { SignUpFormStepsValues } from "../../shared/models/SignUpFormStepsValues";

const isPositive = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value > 0;

/** Wizard step 3: the shared goal and target fields; the estimate shows the details from step 2. */
export default function GoalStep() {
    const { control } = useFormContext<SignUpFormStepsValues>();
    const body = useWatch({ control, name: "bodyMeasurements" });
    // Only a complete, valid step 2 can be estimated from.
    const completeBody = bodyMeasurementsSchema.safeParse(body);

    const bodySummary = [
        { label: "Age", value: isPositive(body?.age) ? `${body.age}` : undefined },
        { label: "Height", value: isPositive(body?.heightCm) ? `${body.heightCm} cm` : undefined },
        { label: "Weight", value: isPositive(body?.weightKg) ? `${body.weightKg} kg` : undefined },
        { label: "Sex", value: body?.equationOption ? EQUATION_LABELS[body.equationOption] : undefined },
        { label: "Activity", value: body?.activityLevel ? ACTIVITY_OPTIONS[body.activityLevel].label : undefined },
    ];

    return (
        <div className="flex flex-col gap-8">
            <GoalTypeField />

            <EstimateTargetsOption bodyMeasurements={completeBody.success ? completeBody.data : undefined}>
                <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">Your details from step 2</p>
                    <Link
                        to="../body"
                        className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        Edit
                    </Link>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-5">
                    {bodySummary.map(({ label, value }) => (
                        <div key={label} className="flex flex-col">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className={value ? "font-medium text-foreground" : "font-medium text-warning"}>
                                {value ?? "Missing"}
                            </dd>
                        </div>
                    ))}
                </dl>
            </EstimateTargetsOption>

            <DailyTargetsFields />
        </div>
    );
}
