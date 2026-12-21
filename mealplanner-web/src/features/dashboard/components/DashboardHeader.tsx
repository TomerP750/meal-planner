import type { ReactNode } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../../shared/ui/Button/Button";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { MealPlanErrorAlert } from "./MealPlanErrorAlert";

type WeekPlanActionsProps = {
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the plan's week: the cached week to refetch after regenerating. */
    weekStartDate: string;
};

/** The actions for a week that has a plan: regenerate it, or open the full week. */
export function WeekPlanActions({ mealPlanId, weekStartDate }: WeekPlanActionsProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;

    const regenerateMutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: () => plannerService.regenerateMealPlan(mealPlanId),
        // Returned so the button keeps spinning until the new plan is on screen.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    return (
        <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex flex-wrap gap-3">
                <Button
                    variant="primary"
                    onClick={() => regenerateMutation.mutate()}
                    isLoading={regenerateMutation.isPending}
                    disabled={isPlanBusy}
                >
                    {!regenerateMutation.isPending && <RefreshCw aria-hidden="true" size={18} />}
                    {regenerateMutation.isPending ? "Regenerating…" : "Regenerate"}
                </Button>
                <Link
                    to="/planner"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-5 font-medium tracking-wide text-foreground transition duration-150 hover:bg-accent hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                    <CalendarDays aria-hidden="true" size={18} />
                    Open weekly plan
                </Link>
            </div>
            {regenerateMutation.isError && <MealPlanErrorAlert error={regenerateMutation.error} />}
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
