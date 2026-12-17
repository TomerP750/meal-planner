import { useFormContext } from "react-hook-form";
import { GOAL_TYPES } from "@mealplanner/shared";
import { Fieldset } from "../../../../shared/ui/Fieldset/Fieldset";
import { RadioCard } from "../../../../shared/ui/RadioCard/RadioCard";
import { GOAL_OPTIONS } from "../constants/optionLabels";
import type { NutritionTargetsFormSlice } from "../models/NutritionTargetsFormSlice";

export function GoalTypeField() {
    const {
        register,
        formState: { errors },
    } = useFormContext<NutritionTargetsFormSlice>();

    return (
        <Fieldset
            legend="Your goal"
            hint="Saved with your targets. It never changes your numbers; set targets that match it."
            required
            error={errors.nutritionTargets?.goalType?.message}
        >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {GOAL_TYPES.map((goal) => (
                    <RadioCard
                        key={goal}
                        value={goal}
                        label={GOAL_OPTIONS[goal].label}
                        description={GOAL_OPTIONS[goal].description}
                        required
                        {...register("nutritionTargets.goalType")}
                    />
                ))}
            </div>
        </Fieldset>
    );
}
