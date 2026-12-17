import { useFormContext } from "react-hook-form";
import {
    ACTIVITY_LEVELS,
    AGE_YEARS,
    EQUATION_OPTIONS,
    HEIGHT_CM,
    WEIGHT_KG,
    type BodyMeasurementsDto,
} from "@mealplanner/shared";
import { Input } from "../../../../shared/ui/Input/Input";
import { Fieldset } from "../../../../shared/ui/Fieldset/Fieldset";
import { RadioCard } from "../../../../shared/ui/RadioCard/RadioCard";
import { ACTIVITY_OPTIONS, EQUATION_LABELS } from "../constants/optionLabels";

/** Any form that holds the body measurements at `bodyMeasurements`. */
type BodyMeasurementsFormSlice = { bodyMeasurements: BodyMeasurementsDto };

export function BodyMeasurementsFields() {
    const {
        register,
        formState: { errors },
    } = useFormContext<BodyMeasurementsFormSlice>();
    const bodyErrors = errors.bodyMeasurements;

    return (
        <div className="flex flex-col gap-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4">
                <Input
                    label="Age"
                    required
                    type="number"
                    inputMode="numeric"
                    min={AGE_YEARS.min}
                    max={AGE_YEARS.max}
                    step={1}
                    placeholder="30"
                    hint={`${AGE_YEARS.min}–${AGE_YEARS.max} years`}
                    error={bodyErrors?.age?.message}
                    {...register("bodyMeasurements.age", { valueAsNumber: true })}
                />
                <Input
                    label="Height (cm)"
                    required
                    type="number"
                    inputMode="decimal"
                    min={HEIGHT_CM.min}
                    max={HEIGHT_CM.max}
                    step="any"
                    placeholder="175"
                    hint={`${HEIGHT_CM.min}–${HEIGHT_CM.max} cm`}
                    error={bodyErrors?.heightCm?.message}
                    {...register("bodyMeasurements.heightCm", { valueAsNumber: true })}
                />
                <Input
                    label="Weight (kg)"
                    required
                    type="number"
                    inputMode="decimal"
                    min={WEIGHT_KG.min}
                    max={WEIGHT_KG.max}
                    step="any"
                    placeholder="70"
                    hint={`${WEIGHT_KG.min}–${WEIGHT_KG.max} kg`}
                    error={bodyErrors?.weightKg?.message}
                    {...register("bodyMeasurements.weightKg", { valueAsNumber: true })}
                />
            </div>

            <Fieldset
                legend="Gender"
                hint="Only used to pick the right calorie formula."
                required
                error={bodyErrors?.equationOption?.message}
            >
                <div className="grid grid-cols-2 gap-3">
                    {EQUATION_OPTIONS.map((option) => (
                        <RadioCard
                            key={option}
                            value={option}
                            label={EQUATION_LABELS[option]}
                            required
                            {...register("bodyMeasurements.equationOption")}
                        />
                    ))}
                </div>
            </Fieldset>

            <Fieldset legend="Activity level" required error={bodyErrors?.activityLevel?.message}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ACTIVITY_LEVELS.map((level) => (
                        <RadioCard
                            key={level}
                            value={level}
                            label={ACTIVITY_OPTIONS[level].label}
                            description={ACTIVITY_OPTIONS[level].description}
                            required
                            {...register("bodyMeasurements.activityLevel")}
                        />
                    ))}
                </div>
            </Fieldset>
        </div>
    );
}
