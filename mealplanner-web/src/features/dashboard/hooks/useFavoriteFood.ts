import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { MEAL_PLAN_MUTATION_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../planner/constants/queryKeys";

/** Adds a food to the user's favorites, or takes it off. */
export function useFavoriteFood() {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const { data: settings } = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });

    const mutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: (saveChange: () => Promise<void>) => saveChange(),
        // Refetched, because the API also stops avoiding a food that becomes a favorite.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: PLANNER_SETTINGS_QUERY_KEY }),
    });

    function addFavorite(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate(() => plannerService.addFavoriteFood(catalogFoodId));
    }

    function removeFavorite(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate(() => plannerService.removeFavoriteFood(catalogFoodId));
    }

    return {
        addFavorite,
        removeFavorite,
        favoriteFoodIds: settings?.favoriteFoodIds ?? [],
        isFavoriteError: mutation.isError,
        isSaving: mutation.isPending,
        isPlanBusy,
    };
}
