import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { getMealRewriteMutationKey, getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { NUTRITION_DISPLAYS } from "../constants/nutritionDisplay";
import { useToggleMealConsumed } from "../hooks/useToggleMealConsumed";
import type { DashboardDay } from "../types/dashboard";
import { formatLongWeekday, formatMonthDay, formatShekels } from "../utils/formatters";
import { buildDayCopyText } from "../utils/mealText";
import { CopyTextButton } from "./CopyTextButton";
import { DashboardCard } from "./DashboardCard";
import { MealPlanErrorAlert } from "./MealPlanErrorAlert";
import { MealRow } from "./MealRow";
import { MealsUpdatingOverlay } from "./MealsUpdatingOverlay";
import { NutritionChip } from "./NutritionChip";

type DayMenuCardProps = {
    day: DashboardDay;
    isToday: boolean;
    mealPlanId: string;
    weekStartDate: string;
};

export function DayMenuCard({ day, isToday, mealPlanId, weekStartDate }: DayMenuCardProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const areMealsUpdating = useIsMutating({ mutationKey: getMealRewriteMutationKey(mealPlanId) }) > 0;
    const { toggleMealConsumed } = useToggleMealConsumed({ mealPlanId, weekStartDate });

    const swapMutation = useMutation({
        mutationKey: getMealRewriteMutationKey(mealPlanId),
        mutationFn: (mealId: string) => plannerService.swapMeal(mealPlanId, mealId),
        // Returned so the row keeps spinning until the new meal is on screen.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    const swappingMealId = swapMutation.isPending ? swapMutation.variables : undefined;

    const weekday = formatLongWeekday(day.date);
    const title = isToday ? `Today's menu · ${weekday}` : `${weekday}'s menu · ${formatMonthDay(day.date)}`;

    function swapMeal(mealId: string) {
        if (isPlanBusy) return;
        swapMutation.mutate(mealId);
    }

    return (
        <DashboardCard
            className="relative"
            title={title}
            meta={
                <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {NUTRITION_DISPLAYS.map((display) => (
                        <NutritionChip key={display.key} display={display} value={day.totals[display.key]} />
                    ))}
                    <span className="font-medium">{formatShekels(day.costInShekels)}</span>
                    <CopyTextButton
                        getText={() => buildDayCopyText(day.meals)}
                        accessibleLabel={`Copy all of ${weekday}'s meals as text`}
                        copiedAnnouncement={`${weekday}'s meals copied`}
                        visibleLabel="Copy all"
                    />
                </span>
            }
        >
            {areMealsUpdating && <MealsUpdatingOverlay />}
            {swapMutation.isError &&<MealPlanErrorAlert error={swapMutation.error} />}
            <ul>
                {day.meals.map((meal) => (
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
