import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";

type ToggleMealConsumedOptions = {
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the plan's week: the cached week to refetch after a toggle. */
    weekStartDate: string;
};

/**
 * Marks a meal as eaten, or not eaten, then refetches its week so the change shows.
 * Clicks while any request is changing the plan are ignored.
 */
export function useToggleMealConsumed({ mealPlanId, weekStartDate }: ToggleMealConsumedOptions) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;

    const mutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: (mealId: string) => plannerService.toggleMealConsumed(mealPlanId, mealId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    function toggleMealConsumed(mealId: string) {
        if (isPlanBusy) return;
        mutation.mutate(mealId);
    }

    return { toggleMealConsumed };
}
