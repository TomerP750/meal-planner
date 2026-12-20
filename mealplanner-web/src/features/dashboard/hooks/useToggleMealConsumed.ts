import { useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey } from "../../planner/constants/queryKeys";

type ToggleMealConsumedOptions = {
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the plan's week: the cached week to refetch after a toggle. */
    weekStartDate: string;
};

/**
 * Marks a meal as eaten, or not eaten, then refetches its week so the change shows.
 * Clicks while a toggle is still saving are ignored.
 */
export function useToggleMealConsumed({ mealPlanId, weekStartDate }: ToggleMealConsumedOptions) {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (mealId: string) => plannerService.toggleMealConsumed(mealPlanId, mealId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    function toggleMealConsumed(mealId: string) {
        if (mutation.isPending) return;
        mutation.mutate(mealId);
    }

    return { toggleMealConsumed };
}
