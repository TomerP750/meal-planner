import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { mealTimeCount, moneySchema, type EatingStyleDto, type PlannerSettingsDto } from "@mealplanner/shared";

/** Any form that holds the budget at `weeklyBudget`; it reads meals per day from `eatingStyle`. */
type WeeklyBudgetFormSlice = Pick<PlannerSettingsDto, "weeklyBudget"> & { eatingStyle: EatingStyleDto };

// Display only. Money stays a decimal string in the form and on the wire; the MVP is ILS only (PRD FR-4).
const shekels = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 2 });

export function WeeklyBudgetField() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<WeeklyBudgetFormSlice>();
    const inputId = useId();
    const describedById = `${inputId}-description`;
    const error = errors.weeklyBudget?.message;

    const [weeklyBudget, mealsPerDay, includeSnack] = useWatch({
        control,
        name: ["weeklyBudget", "eatingStyle.mealsPerDay", "eatingStyle.includeSnack"],
    });

    // Show the breakdown only for an amount the API would accept.
    const parsedAmount = moneySchema.safeParse(weeklyBudget);
    const weekly = parsedAmount.success ? Number(parsedAmount.data) : 0;
    // The snack counts as a meal (PRD: weekly budget ÷ 7 ÷ meals per day).
    const mealsPerWeek = 7 * mealTimeCount(mealsPerDay, includeSnack);

    return (
        <div className="flex flex-col gap-6">
            {/* A large, focused amount field: the section's one number, shown in the primary color. */}
            <div className="flex flex-col gap-2">
                <label htmlFor={inputId} className="text-sm font-medium text-foreground">
                    Weekly food budget
                </label>
                <div
                    className={`flex w-full max-w-xs items-baseline gap-2 rounded-2xl border-2 bg-accent px-5 py-4 transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 motion-reduce:transition-none ${error ? "border-danger focus-within:outline-danger" : "border-input-border focus-within:border-primary focus-within:outline-ring"}`}
                >
                    <span aria-hidden="true" className="text-3xl font-semibold text-primary">
                        ₪
                    </span>
                    <input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="500"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={describedById}
                        className="w-full min-w-0 bg-transparent text-4xl font-bold tracking-tight text-primary tabular-nums placeholder:text-muted-foreground/40 focus:outline-none"
                        {...register("weeklyBudget")}
                    />
                    <span className="shrink-0 text-sm text-muted-foreground">/ week</span>
                </div>
                {error ? (
                    <p id={describedById} className="text-sm text-danger">
                        {error}
                    </p>
                ) : (
                    <p id={describedById} className="text-sm text-muted-foreground">
                        What you want to spend on food each week, in shekels.
                    </p>
                )}
            </div>

            {weekly > 0 && (
                <section
                    aria-labelledby={`${inputId}-breakdown-title`}
                    aria-live="polite"
                    className="rounded-xl border border-divider bg-surface p-4"
                >
                    {/* Not a heading: the field sits under different heading levels in the wizard and in settings. */}
                    <p id={`${inputId}-breakdown-title`} className="text-sm font-semibold text-foreground">
                        That works out to about
                    </p>
                    <dl className="mt-3 grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-0.5">
                            <dt className="text-sm text-muted-foreground">Per day</dt>
                            <dd className="text-xl font-semibold text-primary tabular-nums">
                                {shekels.format(weekly / 7)}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <dt className="text-sm text-muted-foreground">Per meal</dt>
                            <dd className="text-xl font-semibold text-primary tabular-nums">
                                {shekels.format(weekly / mealsPerWeek)}
                            </dd>
                        </div>
                    </dl>
                    <p className="mt-3 text-sm text-muted-foreground">
                        The per-meal amount is a guide for spreading cost evenly, not a limit. Some meals will cost more,
                        some less; your plan stays within the weekly total.
                    </p>
                </section>
            )}
        </div>
    );
}
