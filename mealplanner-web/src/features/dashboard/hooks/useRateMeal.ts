import type { MealRating } from "@mealplanner/shared";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { MEAL_PLAN_MUTATION_KEY, MEAL_PLAN_QUERY_KEY } from "../../planner/constants/queryKeys";

type RateMealVariables = {
    mealId: string;
    rating: MealRating;
};

/** Saves the user's rating of a dish. Clicks while any request is changing the plan are ignored. */
export function useRateMeal(mealPlanId: string) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;

    const mutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: ({ mealId, rating }: RateMealVariables) => plannerService.rateMeal(mealPlanId, mealId, { rating }),
        // Every week, not only this one: a rating belongs to the dish, which other weeks can have too.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: MEAL_PLAN_QUERY_KEY }),
    });

    function rateMeal(mealId: string, rating: MealRating) {
        if (isPlanBusy) return;
        mutation.mutate({ mealId, rating });
    }

    return { rateMeal, isRatingError: mutation.isError };
}
