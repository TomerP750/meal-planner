import { useId, useState, type ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import type { BodyMeasurementsDto, TargetsEstimateDto } from "@mealplanner/shared";
import { Button } from "../../../../shared/ui/Button/Button";
import { Fieldset } from "../../../../shared/ui/Fieldset/Fieldset";
import { RadioCard } from "../../../../shared/ui/RadioCard/RadioCard";
import plannerService from "../../api/plannerService";
import type { NutritionTargetsFormSlice } from "../models/NutritionTargetsFormSlice";

// How the user sets targets (PRD FR-2). A UI choice only; it is not sent with the form.
type TargetMethod = "manual" | "estimate";

type EstimateTargetsOptionProps = {
    /** What the estimate is worked out from. Missing or incomplete: the button is disabled. */
    bodyMeasurements: BodyMeasurementsDto | undefined;
    /** Page-specific details shown at the top of the estimate panel, e.g. the body measurements used. */
    children?: ReactNode;
};

/**
 * Lets the user choose between entering targets and estimating them. The estimate fills the daily
 * targets in the form (the goal stays as chosen); the user can still adjust them before saving.
 */
export function EstimateTargetsOption({ bodyMeasurements, children }: EstimateTargetsOptionProps) {
    const { setValue } = useFormContext<NutritionTargetsFormSlice>();
    const [method, setMethod] = useState<TargetMethod>("manual");
    const radioName = useId();

    const applyEstimate = ({ targetKcal, proteinG, carbsG, fatG }: TargetsEstimateDto["suggestedTargets"]) => {
        const options = { shouldDirty: true, shouldValidate: true };
        setValue("nutritionTargets.proteinG", proteinG, options);
        setValue("nutritionTargets.carbsG", carbsG, options);
        setValue("nutritionTargets.fatG", fatG, options);
        // Last: its check compares the calories with the macros, so those must already be the new ones.
        setValue("nutritionTargets.targetKcal", targetKcal, options);
    };

    // Estimates are calculated on the server (PRD FR-3).
    const { mutate: estimateTargets, isPending, isError } = useMutation<TargetsEstimateDto, Error, BodyMeasurementsDto>({
        mutationFn: plannerService.estimateTargets,
        onSuccess: ({ suggestedTargets }) => applyEstimate(suggestedTargets),
    });

    return (
        <div className="flex flex-col gap-4">
            <Fieldset legend="How do you want to set your targets?">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <RadioCard
                        name={radioName}
                        value="manual"
                        checked={method === "manual"}
                        onChange={() => setMethod("manual")}
                        label="Enter my targets"
                        description="I know my daily calories and macros"
                    />
                    <RadioCard
                        name={radioName}
                        value="estimate"
                        checked={method === "estimate"}
                        onChange={() => setMethod("estimate")}
                        label="Estimate my calories"
                        description="Work it out from my body details"
                    />
                </div>
            </Fieldset>

            {method === "estimate" && (
                <div className="flex flex-col gap-4 rounded-xl border border-divider bg-surface p-4">
                    {children}

                    <p className="text-sm text-muted-foreground">
                        Maintenance calories = resting energy (Mifflin–St Jeor) × your activity level. We don't add a
                        deficit or surplus for your goal; adjust the numbers below if you want one.
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={!bodyMeasurements}
                            isLoading={isPending}
                            onClick={() => bodyMeasurements && estimateTargets(bodyMeasurements)}
                        >
                            Estimate my calories
                        </Button>
                        {!bodyMeasurements && (
                            <p className="text-sm text-muted-foreground">Add your body measurements first.</p>
                        )}
                        {isError && (
                            <p role="alert" className="text-sm font-medium text-danger">
                                We couldn't estimate your calories. Please try again.
                            </p>
                        )}
                    </div>

                    <p className="flex items-start gap-2 text-xs text-muted-foreground">
                        <InfoIcon aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
                        This is an estimate for general meal planning, not medical advice.
                    </p>
                </div>
            )}
        </div>
    );
}
