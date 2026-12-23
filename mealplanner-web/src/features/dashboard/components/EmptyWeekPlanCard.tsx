import { CalendarPlus, Sparkles } from "lucide-react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../../shared/ui/Button/Button";
import plannerService from "../../planner/api/plannerService";
import { getWeekPlanQueryKey, MEAL_PLAN_MUTATION_KEY } from "../../planner/constants/queryKeys";
import { GeneratingMealPlan } from "./GeneratingMealPlan";
import { MealPlanErrorAlert } from "./MealPlanErrorAlert";

type EmptyWeekPlanCardProps = {
    /** The Sunday (YYYY-MM-DD) of the week on screen: the week to generate. */
    weekStartDate: string;
};

/** Shown when the week in view has no meal plan: a short message and the button that generates one. */
export function EmptyWeekPlanCard({ weekStartDate }: EmptyWeekPlanCardProps) {
    const queryClient = useQueryClient();
    const isPlanBusy = useIsMutating({ mutationKey: MEAL_PLAN_MUTATION_KEY }) > 0;

    const generateMutation = useMutation({
        mutationKey: MEAL_PLAN_MUTATION_KEY,
        mutationFn: () => plannerService.generateMealPlan(weekStartDate),
        // Returned so the leaf keeps spinning until the new plan is on screen.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getWeekPlanQueryKey(weekStartDate) }),
    });

    return (
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-12 text-center shadow-card">
            {generateMutation.isPending ? (
                <GeneratingMealPlan />
            ) : (
                <>
                    <CalendarPlus aria-hidden="true" size={40} strokeWidth={1.5} className="text-primary" />
                    <div className="flex flex-col gap-1">
                        <h2 className="text-xl font-semibold">No meal plan has been generated yet</h2>
                        <p className="text-muted-foreground">Click the button to generate one.</p>
                    </div>
                    <Button variant="primary" onClick={() => generateMutation.mutate()} disabled={isPlanBusy}>
                        <Sparkles aria-hidden="true" size={18} />
                        Generate plan
                    </Button>
                    {generateMutation.isError && <MealPlanErrorAlert error={generateMutation.error} />}
                </>
            )}
        </section>
    );
}
