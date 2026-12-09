import { useState } from "react";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import {
    GOAL_TYPES,
    kcalFromMacros,
    MACRO_GRAMS_MAX,
    MACRO_KCAL_TOLERANCE,
    macrosMatchKcal,
    TARGET_KCAL_MAX,
} from "@mealplanner/shared";
import { Button } from "../../../shared/ui/Button/Button";
import { Input } from "../../../shared/ui/Input/Input";
import { RadioCard } from "../../../shared/ui/RadioCard/RadioCard";
import { ACTIVITY_OPTIONS, EQUATION_LABELS, GOAL_OPTIONS } from "../shared/constants/optionLabels";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

// How the user sets targets (PRD FR-2). A UI choice only; it is not sent with the form.
type TargetMethod = "manual" | "estimate";

const legendClassName = "mb-3 text-sm font-medium text-foreground";

const isPositive = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value > 0;

// Display only; stored values keep full precision.
const formatNumber = (value: number) => Math.round(value).toLocaleString();

export default function GoalStep() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();
    const targetErrors = errors.nutritionTargets;

    const [method, setMethod] = useState<TargetMethod>("manual");

    const [targetKcal, proteinG, carbsG, fatG] = useWatch({
        control,
        name: [
            "nutritionTargets.targetKcal",
            "nutritionTargets.proteinG",
            "nutritionTargets.carbsG",
            "nutritionTargets.fatG",
        ],
    });
    const body = useWatch({ control, name: "bodyMeasurements" });

    const allTargetsEntered = [targetKcal, proteinG, carbsG, fatG].every(isPositive);
    const macroKcal = allTargetsEntered ? kcalFromMacros(proteinG, carbsG, fatG) : undefined;
    const macrosAddUp = allTargetsEntered && macrosMatchKcal(targetKcal, proteinG, carbsG, fatG);

    const bodySummary = [
        { label: "Age", value: isPositive(body?.age) ? `${body.age}` : undefined },
        { label: "Height", value: isPositive(body?.heightCm) ? `${body.heightCm} cm` : undefined },
        { label: "Weight", value: isPositive(body?.weightKg) ? `${body.weightKg} kg` : undefined },
        { label: "Sex", value: body?.equationOption ? EQUATION_LABELS[body.equationOption] : undefined },
        { label: "Activity", value: body?.activityLevel ? ACTIVITY_OPTIONS[body.activityLevel].label : undefined },
    ];
    const hasMissingBodyDetails = bodySummary.some(({ value }) => value === undefined);

    return (
        <div className="flex flex-col gap-8">
            <fieldset>
                <legend className={legendClassName}>Your goal</legend>
                <p className="-mt-2 mb-3 text-sm text-muted-foreground">
                    Saved with your targets. It never changes your numbers; set targets that match it.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {GOAL_TYPES.map((goal) => (
                        <RadioCard
                            key={goal}
                            value={goal}
                            label={GOAL_OPTIONS[goal].label}
                            description={GOAL_OPTIONS[goal].description}
                            {...register("nutritionTargets.goalType")}
                        />
                    ))}
                </div>
                {targetErrors?.goalType && <p className="mt-2 text-sm text-danger">{targetErrors.goalType.message}</p>}
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>How do you want to set your targets?</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <RadioCard
                        name="targetMethod"
                        value="manual"
                        checked={method === "manual"}
                        onChange={() => setMethod("manual")}
                        label="Enter my targets"
                        description="I know my daily calories and macros"
                    />
                    <RadioCard
                        name="targetMethod"
                        value="estimate"
                        checked={method === "estimate"}
                        onChange={() => setMethod("estimate")}
                        label="Estimate my calories"
                        description="Work it out from my details in step 2"
                    />
                </div>
            </fieldset>

            {method === "estimate" && (
                <section aria-labelledby="estimate-title" className="flex flex-col gap-4 rounded-xl border border-divider bg-surface-muted p-4">
                    <div className="flex items-baseline justify-between gap-3">
                        <h2 id="estimate-title" className="text-sm font-semibold text-foreground">
                            Your details from step 2
                        </h2>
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

                    <p className="text-sm text-muted-foreground">
                        Maintenance calories = resting energy (Mifflin–St Jeor) × your activity level. We don't add a
                        deficit or surplus for your goal; adjust the numbers below if you want one.
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        {/* Estimates are calculated on the server (PRD FR-3); the request is wired up with the API. */}
                        <Button variant="secondary" size="sm" disabled>
                            Estimate my calories
                        </Button>
                        <p className="text-sm text-muted-foreground">
                            {hasMissingBodyDetails
                                ? "Fill in the missing details in step 2 first."
                                : "Estimates aren't available yet."}
                        </p>
                    </div>

                    <p className="flex items-start gap-2 text-xs text-muted-foreground">
                        <InfoIcon aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
                        This is an estimate for general meal planning, not medical advice.
                    </p>
                </section>
            )}

            <fieldset className="flex flex-col gap-5">
                <legend className={legendClassName}>Daily targets</legend>

                <Input
                    label="Calories (kcal)"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={TARGET_KCAL_MAX}
                    step="any"
                    placeholder="2200"
                    error={targetErrors?.targetKcal?.message}
                    {...register("nutritionTargets.targetKcal", { valueAsNumber: true })}
                />

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4">
                    <Input
                        label="Protein (g)"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        max={MACRO_GRAMS_MAX}
                        step="any"
                        placeholder="150"
                        error={targetErrors?.proteinG?.message}
                        {...register("nutritionTargets.proteinG", { valueAsNumber: true })}
                    />
                    <Input
                        label="Carbs (g)"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        max={MACRO_GRAMS_MAX}
                        step="any"
                        placeholder="250"
                        error={targetErrors?.carbsG?.message}
                        {...register("nutritionTargets.carbsG", { valueAsNumber: true })}
                    />
                    <Input
                        label="Fat (g)"
                        type="number"
                        inputMode="decimal"
                        min={1}
                        max={MACRO_GRAMS_MAX}
                        step="any"
                        placeholder="70"
                        error={targetErrors?.fatG?.message}
                        {...register("nutritionTargets.fatG", { valueAsNumber: true })}
                    />
                </div>

                {/* Live check of kcal = 4P + 4C + 9F against the calorie target (PRD FR-2). */}
                <div aria-live="polite">
                    {allTargetsEntered && macroKcal !== undefined && (
                        <p
                            className={`flex items-start gap-2 rounded-lg p-3 text-sm ${macrosAddUp ? "bg-success-surface text-success" : "bg-warning-surface text-warning"}`}
                        >
                            {macrosAddUp ? (
                                <CircleCheckIcon aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                            ) : (
                                <CircleAlertIcon aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                            )}
                            <span>
                                Your macros add up to {formatNumber(macroKcal)} kcal
                                {macrosAddUp
                                    ? `, within ${MACRO_KCAL_TOLERANCE * 100}% of your ${formatNumber(targetKcal)} kcal target.`
                                    : `, more than ${MACRO_KCAL_TOLERANCE * 100}% away from your ${formatNumber(targetKcal)} kcal target. Adjust them before continuing.`}
                            </span>
                        </p>
                    )}
                </div>
            </fieldset>
        </div>
    );
}
