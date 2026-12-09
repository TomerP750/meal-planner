import { useFormContext } from "react-hook-form";
import { ACTIVITY_LEVELS, AGE_YEARS, EQUATION_OPTIONS, HEIGHT_CM, WEIGHT_KG } from "@mealplanner/shared";
import type { ActivityLevel, EquationOption } from "@mealplanner/shared";
import { Input } from "../../../shared/ui/Input/Input";
import { RadioCard } from "../../../shared/ui/RadioCard/RadioCard";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

const EQUATION_LABELS: Record<EquationOption, string> = {
    MALE: "Male",
    FEMALE: "Female",
};

const ACTIVITY_OPTIONS: Record<ActivityLevel, { label: string; description: string }> = {
    SEDENTARY: { label: "Sedentary", description: "Little or no exercise, mostly sitting" },
    LIGHT: { label: "Lightly active", description: "Light exercise 1–3 days a week" },
    MODERATE: { label: "Moderately active", description: "Moderate exercise 3–5 days a week" },
    ACTIVE: { label: "Very active", description: "Hard exercise 6–7 days a week" },
    VERY_ACTIVE: { label: "Extremely active", description: "Hard daily training or a physical job" },
};

const legendClassName = "mb-3 text-sm font-medium text-foreground";

export default function BodyStep() {
    const {
        register,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();
    const bodyErrors = errors.bodyMeasurements;

    return (
        <div className="flex flex-col gap-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4">
                <Input
                    label="Age"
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

            <fieldset>
                <legend className={legendClassName}>Sex</legend>
                <p className="-mt-2 mb-3 text-sm text-muted-foreground">
                    Only used to pick the right calorie formula.
                </p>
                <div className="grid grid-cols-2 gap-3">
                    {EQUATION_OPTIONS.map((option) => (
                        <RadioCard
                            key={option}
                            value={option}
                            label={EQUATION_LABELS[option]}
                            {...register("bodyMeasurements.equationOption")}
                        />
                    ))}
                </div>
                {bodyErrors?.equationOption && (
                    <p className="mt-2 text-sm text-danger">{bodyErrors.equationOption.message}</p>
                )}
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>Activity level</legend>
                <div className="grid grid-cols-1 gap-3">
                    {ACTIVITY_LEVELS.map((level) => (
                        <RadioCard
                            key={level}
                            value={level}
                            label={ACTIVITY_OPTIONS[level].label}
                            description={ACTIVITY_OPTIONS[level].description}
                            {...register("bodyMeasurements.activityLevel")}
                        />
                    ))}
                </div>
                {bodyErrors?.activityLevel && (
                    <p className="mt-2 text-sm text-danger">{bodyErrors.activityLevel.message}</p>
                )}
            </fieldset>
        </div>
    );
}
