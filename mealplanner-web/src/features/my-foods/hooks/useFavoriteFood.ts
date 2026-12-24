import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { MEAL_PLAN_MUTATION_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../planner/constants/queryKeys";

/** Adds a food to the user's favorites, or takes it off. The API stops avoiding a food that becomes a favorite. */
export function useFavoriteFood() {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;

    const mutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: async (changeFoodIds: (favoriteIds: string[]) => string[]) => {
            // The API replaces the whole list, so the change is made to the latest one.
            const { favoriteFoodIds } = await plannerService.getPlannerSettings();
            return plannerService.updatePlannerSettings({ favoriteFoodIds: changeFoodIds(favoriteFoodIds) });
        },
        onSuccess: (savedSettings) => queryClient.setQueryData(PLANNER_SETTINGS_QUERY_KEY, savedSettings),
    });

    function addFavorite(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate((favoriteIds) => [...new Set([...favoriteIds, catalogFoodId])]);
    }

    function removeFavorite(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate((favoriteIds) => favoriteIds.filter((favoriteId) => favoriteId !== catalogFoodId));
    }

    return {
        addFavorite,
        removeFavorite,
        isFavoriteError: mutation.isError,
        isSaving: mutation.isPending,
        isPlanBusy,
    };
}
