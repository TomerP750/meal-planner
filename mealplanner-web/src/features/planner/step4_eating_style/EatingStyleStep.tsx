import { Controller, useFormContext } from "react-hook-form";
import { DIET_TYPES, MEAL_COUNT_OPTIONS, VARIETY_STYLES } from "@mealplanner/shared";
import { RadioCard } from "../../../shared/ui/RadioCard/RadioCard";
import { DIET_OPTIONS, VARIETY_OPTIONS } from "../shared/constants/optionLabels";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

const legendClassName = "mb-3 text-sm font-medium text-foreground";
const hintClassName = "-mt-2 mb-3 text-sm text-muted-foreground";

export default function EatingStyleStep() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();
    const settingsErrors = errors.plannerSettings;

    return (
        <div className="flex flex-col gap-8">
            <fieldset>
                <legend className={legendClassName}>Meals per day</legend>
                {/* Controller, not register: a native radio's value is a string, and mealsPerDay is a number. */}
                <Controller
                    control={control}
                    name="plannerSettings.mealsPerDay"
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
                                />
                            ))}
                        </div>
                    )}
                />

                <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                    <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-primary"
                        {...register("plannerSettings.includeSnack")}
                    />
                    Add a daily snack
                </label>
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>Diet</legend>
                <p className={hintClassName}>We only plan with foods that fit it.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {DIET_TYPES.map((diet) => (
                        <RadioCard
                            key={diet}
                            value={diet}
                            label={DIET_OPTIONS[diet].label}
                            description={DIET_OPTIONS[diet].description}
                            {...register("plannerSettings.dietType")}
                        />
                    ))}
                </div>
                {settingsErrors?.dietType && <p className="mt-2 text-sm text-danger">{settingsErrors.dietType.message}</p>}
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>Variety across the week</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {VARIETY_STYLES.map((style) => (
                        <RadioCard
                            key={style}
                            value={style}
                            label={VARIETY_OPTIONS[style].label}
                            description={VARIETY_OPTIONS[style].description}
                            {...register("plannerSettings.varietyStyle")}
                        />
                    ))}
                </div>
                {settingsErrors?.varietyStyle && (
                    <p className="mt-2 text-sm text-danger">{settingsErrors.varietyStyle.message}</p>
                )}
            </fieldset>
        </div>
    );
}
