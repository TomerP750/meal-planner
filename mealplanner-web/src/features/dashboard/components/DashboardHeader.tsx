import { CalendarDays, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../../shared/ui/Button/Button";

type DashboardHeaderProps = {
    weekRangeLabel: string;
};

export function DashboardHeader({ weekRangeLabel }: DashboardHeaderProps) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="text-sm font-medium text-muted-foreground">Week of {weekRangeLabel}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Your week is planned</h1>
            </div>

            <div className="flex flex-wrap gap-3">
                <Button variant="secondary">
                    <RefreshCw aria-hidden="true" size={18} />
                    Regenerate
                </Button>
                <Link
                    to="/planner"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-primary to-primary-strong px-5 font-medium tracking-wide text-primary-foreground shadow-card transition duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                    <CalendarDays aria-hidden="true" size={18} />
                    Open weekly plan
                </Link>
            </div>
        </header>
    );
}
