import type { ReactNode } from "react";
import { UtensilsCrossed, Wallet, type LucideIcon } from "lucide-react";
import { DAYS_PER_WEEK } from "@mealplanner/shared";
import type { DashboardData } from "../types/dashboard";
import { CALORIES_DISPLAY, MACRO_DISPLAYS } from "../constants/nutritionDisplay";
import { formatShekels, formatWholeNumber } from "../utils/formatters";
import { NutritionChip } from "./NutritionChip";

type SummaryTileProps = {
    icon: LucideIcon;
    iconClassName?: string;
    label: string;
    children: ReactNode;
};

export function SummaryTile({ icon: Icon, iconClassName = "text-primary", label, children }: SummaryTileProps) {
    return (
        <article className="rounded-2xl bg-surface p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Icon aria-hidden="true" size={18} className={`shrink-0 ${iconClassName}`} />
                {label}
            </h2>
            <div className="mt-3">{children}</div>
        </article>
    );
}

type BudgetUsedBarProps = {
    /** 0–100; a plan over budget shows a full bar. */
    usedPercent: number;
    /** Fills the bar in the danger color. */
    isOverBudget?: boolean;
};

export function BudgetUsedBar({ usedPercent, isOverBudget = false }: BudgetUsedBarProps) {
    const fillClassName = isOverBudget ? "bg-danger" : "bg-linear-to-r from-primary to-primary-strong";

    return (
        <div
            role="progressbar"
            aria-label="Weekly budget used"
            aria-valuenow={Math.round(usedPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-accent"
        >
            <div className={`h-full rounded-full ${fillClassName}`} style={{ width: `${usedPercent}%` }} />
        </div>
    );
}

type BudgetBalanceProps = {
    weeklyBudgetInShekels: number;
    weeklyCostInShekels: number;
};

/** "₪88 left", or "₪20 over budget" in the danger color, so the words say it, not only the color. */
function BudgetBalance({ weeklyBudgetInShekels, weeklyCostInShekels }: BudgetBalanceProps) {
    const balanceInShekels = weeklyBudgetInShekels - weeklyCostInShekels;

    if (balanceInShekels < 0) {
        return <span className="font-semibold text-danger">{formatShekels(-balanceInShekels)} over budget</span>;
    }
    return <span>{formatShekels(balanceInShekels)} left</span>;
}

type SummaryTilesProps = {
    data: DashboardData;
};

export function SummaryTiles({ data }: SummaryTilesProps) {
    const isOverBudget = data.weeklyCostInShekels > data.weeklyBudgetInShekels;
    const budgetUsedPercent = Math.min(100, (data.weeklyCostInShekels / data.weeklyBudgetInShekels) * 100);
    const dailyAverageCostInShekels = data.weeklyCostInShekels / DAYS_PER_WEEK;
    const mealsPerDayLabel = data.includeSnack ? " meals + snack / day" : " meals / day";

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryTile icon={Wallet} label="Weekly cost (estimate)">
                <p className="text-2xl font-bold">
                    {formatShekels(data.weeklyCostInShekels)}
                    <span className="text-base font-medium text-muted-foreground"> / {formatShekels(data.weeklyBudgetInShekels)}</span>
                </p>
                <BudgetUsedBar usedPercent={budgetUsedPercent} isOverBudget={isOverBudget} />
                <p className="mt-2 text-sm text-muted-foreground">
                    <BudgetBalance weeklyBudgetInShekels={data.weeklyBudgetInShekels} weeklyCostInShekels={data.weeklyCostInShekels} />
                    {` · avg ${formatShekels(dailyAverageCostInShekels)}/day`}
                </p>
            </SummaryTile>

            <SummaryTile icon={CALORIES_DISPLAY.icon} iconClassName="text-kcal" label="Daily target">
                <p className="text-2xl font-bold">
                    {formatWholeNumber(data.dailyTargets.kcal)}
                    <span className="text-base font-medium text-muted-foreground"> kcal</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {MACRO_DISPLAYS.map((display) => (
                        <NutritionChip key={display.key} display={display} value={data.dailyTargets[display.key]} />
                    ))}
                </div>
            </SummaryTile>

            <SummaryTile icon={UtensilsCrossed} label="Day structure">
                <p className="text-2xl font-bold">
                    {data.mealsPerDay}
                    <span className="text-base font-medium text-muted-foreground">{mealsPerDayLabel}</span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{data.varietyLabel}</p>
            </SummaryTile>
        </div>
    );
}
