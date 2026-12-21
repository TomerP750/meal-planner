import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { useToggleMealConsumed } from "../hooks/useToggleMealConsumed";
import type { DashboardDay, DashboardMeal } from "../types/dashboard";
import { formatLongWeekday, formatShekels, formatWholeNumber } from "../utils/formatters";
import { buildDayCopyText } from "../utils/mealText";
import { CopyTextButton } from "./CopyTextButton";
import { DashboardCard } from "./DashboardCard";
import { MealPlanErrorAlert } from "./MealPlanErrorAlert";
import { MealRow } from "./MealRow";

type TodayMenuCardProps = {
    today: DashboardDay;
    meals: DashboardMeal[];
    /** The plan the meals belong to, for the eaten toggle and swap. */
    mealPlanId: string;
    /** The Sunday (YYYY-MM-DD) of the week on screen, so a change refreshes that week. */
    weekStartDate: string;
};

export function TodayMenuCard({ today, meals, mealPlanId, weekStartDate }: TodayMenuCardProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const { toggleMealConsumed } = useToggleMealConsumed({ mealPlanId, weekStartDate });

    const swapMutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: (mealId: string) => plannerService.swapMeal(mealPlanId, mealId),
        // Returned so the row keeps spinning until the new meal is on screen.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    const swappingMealId = swapMutation.isPending ? swapMutation.variables : undefined;

    function swapMeal(mealId: string) {
        if (isPlanBusy) return;
        swapMutation.mutate(mealId);
    }

    return (
        <DashboardCard
            title={`Today's menu · ${formatLongWeekday(today.date)}`}
            meta={
                <span className="flex items-center gap-3">
                    {formatWholeNumber(today.totals.kcal)} kcal · {formatShekels(today.costInShekels)}
                    <CopyTextButton
                        getText={() => buildDayCopyText(meals)}
                        accessibleLabel="Copy all of today's meals as text"
                        copiedAnnouncement="Today's meals copied"
                        visibleLabel="Copy all"
                    />
                </span>
            }
        >
            {swapMutation.isError && <MealPlanErrorAlert error={swapMutation.error} />}
            <ul>
                {meals.map((meal) => (
                    <MealRow
                        key={meal.id}
                        meal={meal}
                        onToggleConsumed={toggleMealConsumed}
                        onSwap={swapMeal}
                        isSwapping={meal.id === swappingMealId}
                        isDisabled={isPlanBusy}
                    />
                ))}
            </ul>
        </DashboardCard>
    );
}
