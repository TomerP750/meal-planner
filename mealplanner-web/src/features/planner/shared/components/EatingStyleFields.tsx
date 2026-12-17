import { Controller, useFormContext } from "react-hook-form";
import { DIET_TYPES, MEAL_COUNT_OPTIONS, VARIETY_STYLES, type EatingStyleDto } from "@mealplanner/shared";
import { Fieldset } from "../../../../shared/ui/Fieldset/Fieldset";
import { RadioCard } from "../../../../shared/ui/RadioCard/RadioCard";
import { DIET_OPTIONS, VARIETY_OPTIONS } from "../constants/optionLabels";

/** Any form that holds the eating style at `eatingStyle`. */
type EatingStyleFormSlice = { eatingStyle: EatingStyleDto };

export function EatingStyleFields() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<EatingStyleFormSlice>();
    const eatingStyleErrors = errors.eatingStyle;

    return (
        <div className="flex flex-col gap-8">
            <Fieldset legend="Meals per day" required error={eatingStyleErrors?.mealsPerDay?.message}>
                {/* Controller, not register: a native radio's value is a string, and mealsPerDay is a number. */}
                <Controller
                    control={control}
                    name="eatingStyle.mealsPerDay"
                    render={({ field }) => (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {MEAL_COUNT_OPTIONS.map((count) => (
                                <RadioCard
                                    key={count}
                                    name={field.name}
                                    value={count}
                                    checked={field.value === count}
                                    onChange={() => field.onChange(count)}
                                    onBlur={field.onBlur}
                                    label={`${count} meals`}
                                    required
                                />
                            ))}
                        </div>
                    )}
                />

                <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                    <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-primary"
                        {...register("eatingStyle.includeSnack")}
                    />
                    Add a daily snack
                </label>
            </Fieldset>

            <Fieldset
                legend="Diet"
                hint="We only plan with foods that fit it."
                required
                error={eatingStyleErrors?.dietType?.message}
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {DIET_TYPES.map((diet) => (
                        <RadioCard
                            key={diet}
                            value={diet}
                            label={DIET_OPTIONS[diet].label}
                            description={DIET_OPTIONS[diet].description}
                            required
                            {...register("eatingStyle.dietType")}
                        />
                    ))}
                </div>
            </Fieldset>

            <Fieldset legend="Variety across the week" required error={eatingStyleErrors?.varietyStyle?.message}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {VARIETY_STYLES.map((style) => (
                        <RadioCard
                            key={style}
                            value={style}
                            label={VARIETY_OPTIONS[style].label}
                            description={VARIETY_OPTIONS[style].description}
                            required
                            {...register("eatingStyle.varietyStyle")}
                        />
                    ))}
                </div>
            </Fieldset>
        </div>
    );
}
