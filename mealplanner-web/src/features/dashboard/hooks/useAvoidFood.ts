import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { MEAL_PLAN_MUTATION_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../planner/constants/queryKeys";

/** Adds a food to the user's foods to avoid, or takes it off. Only new meals are affected. */
export function useAvoidFood() {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const { data: settings } = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });

    const mutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: async (changeFoodIds: (avoidedIds: string[]) => string[]) => {
            // The API replaces the whole section, so the change is made to the latest list and sent with the allergens.
            const { foodsToAvoid } = await plannerService.getPlannerSettings();
            const catalogFoodIds = changeFoodIds(foodsToAvoid.catalogFoodIds);
            return plannerService.updatePlannerSettings({ foodsToAvoid: { ...foodsToAvoid, catalogFoodIds } });
        },
        onSuccess: (savedSettings) => queryClient.setQueryData(PLANNER_SETTINGS_QUERY_KEY, savedSettings),
    });

    function avoidFood(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate((avoidedIds) => [...new Set([...avoidedIds, catalogFoodId])]);
    }

    function allowFood(catalogFoodId: string) {
        if (isPlanBusy) return;
        mutation.mutate((avoidedIds) => avoidedIds.filter((avoidedId) => avoidedId !== catalogFoodId));
    }

    return {
        avoidFood,
        allowFood,
        avoidedFoodIds: settings?.foodsToAvoid.catalogFoodIds ?? [],
        isAvoidError: mutation.isError,
        isSaving: mutation.isPending,
        isPlanBusy,
    };
}
