import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import plannerService from "../../planner/api/plannerService";
import { getMealRewriteMutationKey, getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { NUTRITION_DISPLAYS } from "../constants/nutritionDisplay";
import { useAvoidFood } from "../hooks/useAvoidFood";
import { useFavoriteFood } from "../hooks/useFavoriteFood";
import { useRateMeal } from "../hooks/useRateMeal";
import { useToggleMealConsumed } from "../hooks/useToggleMealConsumed";
import type { DashboardDay } from "../types/dashboard";
import { formatLongWeekday, formatMonthDay, formatShekels, toLocalIsoDate } from "../utils/formatters";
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
    isPast: boolean;
    mealPlanId: string;
    weekStartDate: string;
};

export function DayMenuCard({ day, isToday, isPast, mealPlanId, weekStartDate }: DayMenuCardProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;
    const areMealsUpdating = useIsMutating({ mutationKey: getMealRewriteMutationKey(mealPlanId) }) > 0;
    const { toggleMealConsumed } = useToggleMealConsumed({ mealPlanId, weekStartDate });
    const { rateMeal, isRatingError } = useRateMeal(mealPlanId);
    const { avoidFood, allowFood, avoidedFoodIds, isAvoidError } = useAvoidFood();
    const { addFavorite, removeFavorite, favoriteFoodIds, isFavoriteError } = useFavoriteFood();

    const swapMutation = useMutation({
        mutationKey: getMealRewriteMutationKey(mealPlanId),
        mutationFn: (mealId: string) =>
            plannerService.swapMeal(mealPlanId, mealId, { today: toLocalIsoDate(new Date()) }),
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

    function toggleFavorite(catalogFoodId: string) {
        if (favoriteFoodIds.includes(catalogFoodId)) {
            removeFavorite(catalogFoodId);
        } else {
            addFavorite(catalogFoodId);
        }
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
            {isRatingError && (
                <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
                    Couldn't save your rating. Try again.
                </p>
            )}
            {isAvoidError && (
                <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
                    Couldn't update your foods to avoid. Try again.
                </p>
            )}
            {isFavoriteError && (
                <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
                    Couldn't update your favorite foods. Try again.
                </p>
            )}
            <ul>
                {day.meals.map((meal) => (
                    <MealRow
                        key={meal.id}
                        meal={meal}
                        avoidedFoodIds={avoidedFoodIds}
                        onAvoidFood={avoidFood}
                        onAllowFood={allowFood}
                        favoriteFoodIds={favoriteFoodIds}
                        onToggleFavorite={toggleFavorite}
                        onToggleConsumed={toggleMealConsumed}
                        onSwap={swapMeal}
                        onRate={rateMeal}
                        canSwap={!isPast && !meal.isConsumed}
                        isSwapping={meal.id === swappingMealId}
                        // Not isPlanBusy: dimming every button for a quick save looks like a flicker.
                        isDisabled={areMealsUpdating}
                    />
                ))}
            </ul>
        </DashboardCard>
    );
}
