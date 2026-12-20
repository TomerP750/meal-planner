import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getWeekPlanQueryKey } from "../../planner/constants/queryKeys";

/**
 * Marks a meal as eaten, or not eaten, then refetches its week so the change shows.
 * Clicks while a toggle is still saving are ignored.
 *
 * Placeholder: mutationFn becomes plannerService.toggleMealConsumed(mealPlanId, mealId)
 * once the web service method exists; the hook will then take the plan id too.
 */
export function useToggleMealConsumed(weekStartDate: string) {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: async (_mealId: string): Promise<void> => {},
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    function toggleMealConsumed(mealId: string) {
        if (mutation.isPending) return;
        mutation.mutate(mealId);
    }

    return { toggleMealConsumed };
}
