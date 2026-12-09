import { Controller, useFormContext, useWatch } from "react-hook-form";
import {
    DIET_TYPES,
    MACRO_EMPHASES,
    MEALS_PER_DAY,
    mealSlotsForDay,
    VARIETY_STYLES,
} from "@mealplanner/shared";
import { RadioCard } from "../../../shared/ui/RadioCard/RadioCard";
import {
    DIET_OPTIONS,
    MACRO_EMPHASIS_LABELS,
    MEAL_SLOT_LABELS,
    VARIETY_OPTIONS,
} from "../shared/constants/optionLabels";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

const MEAL_COUNTS = Array.from(
    { length: MEALS_PER_DAY.max - MEALS_PER_DAY.min + 1 },
    (_, index) => MEALS_PER_DAY.min + index,
);

const legendClassName = "mb-3 text-sm font-medium text-foreground";
const hintClassName = "-mt-2 mb-3 text-sm text-muted-foreground";

export default function EatingStyleStep() {
    const {
        register,
        control,
        getValues,
        setValue,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();
    const settingsErrors = errors.plannerSettings;

    const [mealsPerDay, includeSnack] = useWatch({
        control,
        name: ["plannerSettings.mealsPerDay", "plannerSettings.includeSnack"],
    });
    const slots = mealSlotsForDay(mealsPerDay, includeSnack);

    // mealEmphases holds one entry per meal slot, in day order (mealSlotsForDay). When the day changes,
    // rebuild it for the new slots, keeping each slot's choice and starting new slots as Balanced.
    const updateDay = (
        previous: { meals: number; snack: boolean },
        next: { meals: number; snack: boolean },
    ) => {
        const previousEmphases = getValues("plannerSettings.mealEmphases") ?? [];
        const emphasisBySlot = new Map(
            mealSlotsForDay(previous.meals, previous.snack).map((slot, index) => [slot, previousEmphases[index]]),
        );
        setValue(
            "plannerSettings.mealEmphases",
            mealSlotsForDay(next.meals, next.snack).map((slot) => emphasisBySlot.get(slot) ?? "BALANCED"),
        );
    };

    return (
        <div className="flex flex-col gap-8">
            <fieldset>
                <legend className={legendClassName}>Meals per day</legend>
                <Controller
                    control={control}
                    name="plannerSettings.mealsPerDay"
                    render={({ field }) => (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {MEAL_COUNTS.map((count) => (
                                <RadioCard
                                    key={count}
                                    name={field.name}
                                    value={count}
                                    checked={field.value === count}
                                    onChange={() => {
                                        updateDay(
                                            { meals: field.value, snack: includeSnack },
                                            { meals: count, snack: includeSnack },
                                        );
                                        field.onChange(count);
                                    }}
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
                        {...register("plannerSettings.includeSnack", {
                            onChange: (event) =>
                                updateDay(
                                    { meals: mealsPerDay, snack: !event.target.checked },
                                    { meals: mealsPerDay, snack: event.target.checked },
                                ),
                        })}
                    />
                    Add a daily snack
                </label>
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>Focus of each meal</legend>
                <p className={hintClassName}>
                    How each meal splits your daily targets. A balanced meal takes an even share; the others lean
                    toward one macro. The same plan applies to every day.
                </p>
                <ul className="flex flex-col divide-y divide-divider rounded-xl border border-divider">
                    {slots.map((slot, index) => {
                        const selectId = `meal-emphasis-${slot}`;
                        return (
                            <li key={slot} className="flex items-center justify-between gap-4 px-4 py-2.5">
                                <label htmlFor={selectId} className="text-sm font-medium text-foreground">
                                    {MEAL_SLOT_LABELS[slot]}
                                </label>
                                <select
                                    id={selectId}
                                    className="min-h-10 w-40 rounded-lg border border-input-border bg-input px-3 text-sm text-foreground focus:border-ring focus:outline-2 focus:outline-offset-1 focus:outline-ring"
                                    {...register(`plannerSettings.mealEmphases.${index}`)}
                                >
                                    {MACRO_EMPHASES.map((emphasis) => (
                                        <option key={emphasis} value={emphasis}>
                                            {MACRO_EMPHASIS_LABELS[emphasis]}
                                        </option>
                                    ))}
                                </select>
                            </li>
                        );
                    })}
                </ul>
                {settingsErrors?.mealEmphases?.message && (
                    <p className="mt-2 text-sm text-danger">{settingsErrors.mealEmphases.message}</p>
                )}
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
