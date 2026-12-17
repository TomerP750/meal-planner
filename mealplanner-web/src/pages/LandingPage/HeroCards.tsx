import { CircleCheck, Wallet } from "lucide-react";
import { BudgetUsedBar, SummaryTile } from "../../features/dashboard/components/SummaryTiles";
import { NutritionChip } from "../../features/dashboard/components/NutritionChip";
import { CALORIES_DISPLAY, MACRO_DISPLAYS } from "../../features/dashboard/constants/nutritionDisplay";
import type { NutritionKey } from "../../features/dashboard/types/dashboard";
import { formatShekels, formatWholeNumber } from "../../features/dashboard/utils/formatters";

// Sample numbers for the preview: a believable week, not real data.
const SAMPLE_DAILY_TARGETS: Record<NutritionKey, number> = { kcal: 2300, proteinG: 160, carbsG: 220, fatG: 70 };
const SAMPLE_WEEKLY_COST_IN_SHEKELS = 412;
const SAMPLE_WEEKLY_BUDGET_IN_SHEKELS = 450;
const SAMPLE_DAYS_ON_TARGET = 6;
const DAYS_PER_WEEK = 7;

/**
 * The dashboard's own summary tiles, with sample numbers, floating beside the hero text as a
 * preview of the app. Decorative (hidden from screen readers) and shown only on wide screens,
 * where there is room beside the title.
 */
export function HeroCards() {
    const budgetUsedPercent = (SAMPLE_WEEKLY_COST_IN_SHEKELS / SAMPLE_WEEKLY_BUDGET_IN_SHEKELS) * 100;
    const remainingBudgetInShekels = SAMPLE_WEEKLY_BUDGET_IN_SHEKELS - SAMPLE_WEEKLY_COST_IN_SHEKELS;

    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden xl:block">
            <div className="absolute top-[24%] left-[3%] w-60 -rotate-2">
                <SummaryTile icon={CALORIES_DISPLAY.icon} iconClassName="text-kcal" label="Daily target">
                    <p className="text-2xl font-bold">
                        {formatWholeNumber(SAMPLE_DAILY_TARGETS.kcal)}
                        <span className="text-base font-medium text-muted-foreground"> kcal</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {MACRO_DISPLAYS.map((display) => (
                            <NutritionChip key={display.key} display={display} value={SAMPLE_DAILY_TARGETS[display.key]} />
                        ))}
                    </div>
                </SummaryTile>
            </div>

            <div className="absolute bottom-[18%] left-[7%] w-60 rotate-2">
                <SummaryTile icon={CircleCheck} iconClassName="text-success" label="Plan status">
                    <p className="text-2xl font-bold text-success">On target</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {SAMPLE_DAYS_ON_TARGET} of {DAYS_PER_WEEK} days within your targets
                    </p>
                </SummaryTile>
            </div>

            <div className="absolute top-[52%] right-[3%] w-64 rotate-2">
                <SummaryTile icon={Wallet} label="Weekly cost (estimate)">
                    <p className="text-2xl font-bold">
                        {formatShekels(SAMPLE_WEEKLY_COST_IN_SHEKELS)}
                        <span className="text-base font-medium text-muted-foreground">
                            {" "}
                            / {formatShekels(SAMPLE_WEEKLY_BUDGET_IN_SHEKELS)}
                        </span>
                    </p>
                    <BudgetUsedBar usedPercent={budgetUsedPercent} />
                    <p className="mt-2 text-sm text-muted-foreground">
                        {formatShekels(remainingBudgetInShekels)} left · avg{" "}
                        {formatShekels(SAMPLE_WEEKLY_COST_IN_SHEKELS / DAYS_PER_WEEK)}/day
                    </p>
                </SummaryTile>
            </div>
        </div>
    );
}
