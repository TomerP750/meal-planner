import { useFormContext, useWatch } from "react-hook-form";
import { mealSlotCount, moneySchema } from "@mealplanner/shared";
import { Input } from "../../../shared/ui/Input/Input";
import type { OnboardingFormValues } from "../shared/models/OnboardingFormValues";

// Display only. Money stays a decimal string in the form and on the wire; the MVP is ILS only (PRD FR-4).
const shekels = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 2 });

export default function BudgetStep() {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<OnboardingFormValues>();

    const [weeklyAmount, mealsPerDay, includeSnack] = useWatch({
        control,
        name: ["budget.weeklyAmount", "plannerSettings.mealsPerDay", "plannerSettings.includeSnack"],
    });

    // Show the breakdown only for an amount the API would accept.
    const parsedAmount = moneySchema.safeParse(weeklyAmount);
    const weekly = parsedAmount.success ? Number(parsedAmount.data) : 0;
    // The snack counts as a meal (PRD: weekly budget ÷ 7 ÷ meals per day).
    const mealsPerWeek = 7 * mealSlotCount(mealsPerDay, includeSnack);

    return (
        <div className="flex flex-col gap-6">
            <Input
                label="Weekly food budget (₪)"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="500"
                hint="What you want to spend on food each week, in shekels."
                error={errors.budget?.weeklyAmount?.message}
                {...register("budget.weeklyAmount")}
            />

            {weekly > 0 && (
                <section
                    aria-labelledby="budget-breakdown-title"
                    aria-live="polite"
                    className="rounded-xl border border-divider bg-surface-muted p-4"
                >
                    <h2 id="budget-breakdown-title" className="text-sm font-semibold text-foreground">
                        That works out to about
                    </h2>
                    <dl className="mt-3 grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-0.5">
                            <dt className="text-sm text-muted-foreground">Per day</dt>
                            <dd className="text-xl font-semibold text-foreground tabular-nums">
                                {shekels.format(weekly / 7)}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <dt className="text-sm text-muted-foreground">Per meal</dt>
                            <dd className="text-xl font-semibold text-foreground tabular-nums">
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
