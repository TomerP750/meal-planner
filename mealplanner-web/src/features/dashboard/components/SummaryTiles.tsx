import type { ReactNode } from "react";
import { CircleCheck, UtensilsCrossed, Wallet, type LucideIcon } from "lucide-react";
import type { DashboardData } from "../types/dashboard";
import { CALORIES_DISPLAY, MACRO_DISPLAYS } from "../constants/nutritionDisplay";
import { formatShekels, formatWholeNumber } from "../utils/formatters";
import { NutritionChip } from "./NutritionChip";

const DAYS_PER_WEEK = 7;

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
    /** 0–100. */
    usedPercent: number;
};

export function BudgetUsedBar({ usedPercent }: BudgetUsedBarProps) {
    return (
        <div
            role="progressbar"
            aria-label="Weekly budget used"
            aria-valuenow={Math.round(usedPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-accent"
        >
            <div className="h-full rounded-full bg-linear-to-r from-primary to-primary-strong" style={{ width: `${usedPercent}%` }} />
        </div>
    );
}

type SummaryTilesProps = {
    data: DashboardData;
};

export function SummaryTiles({ data }: SummaryTilesProps) {
    const daysWithinTargets = data.days.filter((day) => day.isWithinTargets).length;
    const remainingBudgetInShekels = data.weeklyBudgetInShekels - data.weeklyCostInShekels;
    const budgetUsedPercent = Math.min(100, (data.weeklyCostInShekels / data.weeklyBudgetInShekels) * 100);
    const dailyAverageCostInShekels = data.weeklyCostInShekels / DAYS_PER_WEEK;

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryTile icon={CircleCheck} iconClassName="text-success" label="Plan status">
                <p className="text-2xl font-bold text-success">On target</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    {daysWithinTargets} of {data.days.length} days within your targets
                </p>
            </SummaryTile>

            <SummaryTile icon={Wallet} label="Weekly cost (estimate)">
                <p className="text-2xl font-bold">
                    {formatShekels(data.weeklyCostInShekels)}
                    <span className="text-base font-medium text-muted-foreground"> / {formatShekels(data.weeklyBudgetInShekels)}</span>
                </p>
                <BudgetUsedBar usedPercent={budgetUsedPercent} />
                <p className="mt-2 text-sm text-muted-foreground">
                    {formatShekels(remainingBudgetInShekels)} left · avg {formatShekels(dailyAverageCostInShekels)}/day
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
                    <span className="text-base font-medium text-muted-foreground"> meals / day</span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{data.varietyLabel}</p>
            </SummaryTile>
        </div>
    );
}
