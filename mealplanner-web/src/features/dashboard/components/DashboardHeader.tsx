import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../../shared/ui/Button/Button";
import plannerService from "../../planner/api/plannerService";
import { getMealRewriteMutationKey, getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { MealPlanErrorAlert } from "./MealPlanErrorAlert";

type WeekPlanActionsProps = {
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the plan's week: the cached week to refetch after regenerating. */
    weekStartDate: string;
};

export function WeekPlanActions({ mealPlanId, weekStartDate }: WeekPlanActionsProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const areMealsUpdating = useIsMutating({ mutationKey: getMealRewriteMutationKey(mealPlanId) }) > 0;

    const regenerateMutation = useMutation({
        mutationKey: getMealRewriteMutationKey(mealPlanId),
        mutationFn: () => plannerService.regenerateMealPlan(mealPlanId),
        // Returned so the button keeps spinning until the new plan is on screen.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    function regenerate() {
        if (isPlanBusy) return;
        regenerateMutation.mutate();
    }

    return (
        <div className="flex flex-col items-start gap-3 sm:items-end">
            <Button
                variant="primary"
                onClick={regenerate}
                isLoading={regenerateMutation.isPending}
                disabled={areMealsUpdating}
            >
                {!regenerateMutation.isPending && <RefreshCw aria-hidden="true" size={18} />}
                {regenerateMutation.isPending ? "Regenerating…" : "Regenerate"}
            </Button>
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
