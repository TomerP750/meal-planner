import type { ReactNode } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../../shared/ui/Button/Button";

/** The actions for a week that has a plan: regenerate it, or open the full week. */
export function WeekPlanActions() {
    return (
        <div className="flex flex-wrap gap-3">
            <Button variant="primary">
                <RefreshCw aria-hidden="true" size={18} />
                Regenerate
            </Button>
            <Link
                to="/planner"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-5 font-medium tracking-wide text-foreground transition duration-150 hover:bg-accent hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
                <CalendarDays aria-hidden="true" size={18} />
                Open weekly plan
            </Link>
        </div>
    );
}

type DashboardHeaderProps = {
    weekRangeLabel: string;
    title: string;
    /** Shown on the right, such as WeekPlanActions; left out when there is nothing to act on. */
    actions?: ReactNode;
};

export function DashboardHeader({ weekRangeLabel, title, actions }: DashboardHeaderProps) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="text-sm font-medium text-muted-foreground">Week of {weekRangeLabel}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            </div>
            {actions}
        </header>
    );
}
