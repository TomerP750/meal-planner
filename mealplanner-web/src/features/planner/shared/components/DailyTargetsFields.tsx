import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import {
    kcalFromMacros,
    MACRO_GRAMS_MAX,
    MACRO_KCAL_TOLERANCE,
    macrosMatchKcal,
    TARGET_KCAL_MAX,
} from "@mealplanner/shared";
import { Input } from "../../../../shared/ui/Input/Input";
import { Fieldset } from "../../../../shared/ui/Fieldset/Fieldset";
import type { NutritionTargetsFormSlice } from "../models/NutritionTargetsFormSlice";

const isPositive = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value > 0;

// Display only; stored values keep full precision.
const formatNumber = (value: number) => Math.round(value).toLocaleString();

/** Daily calories and macros, with a live check that the macros add up to the calories (PRD FR-2). */
export function DailyTargetsFields() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<NutritionTargetsFormSlice>();
    const targetErrors = errors.nutritionTargets;

    const [targetKcal, proteinG, carbsG, fatG] = useWatch({
        control,
        name: [
            "nutritionTargets.targetKcal",
            "nutritionTargets.proteinG",
            "nutritionTargets.carbsG",
            "nutritionTargets.fatG",
        ],
    });

    const allTargetsEntered = [targetKcal, proteinG, carbsG, fatG].every(isPositive);
    const macroKcal = allTargetsEntered ? kcalFromMacros(proteinG, carbsG, fatG) : undefined;
    const macrosAddUp = allTargetsEntered && macrosMatchKcal(targetKcal, proteinG, carbsG, fatG);

    return (
        <Fieldset legend="Daily targets" className="flex flex-col gap-5">
            <Input
                label="Calories (kcal)"
                required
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
                    required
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
                    required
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
                    required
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
                                : `, more than ${MACRO_KCAL_TOLERANCE * 100}% away from your ${formatNumber(targetKcal)} kcal target. Adjust them so they add up.`}
                        </span>
                    </p>
                )}
            </div>
        </Fieldset>
    );
}
