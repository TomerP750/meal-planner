import { useFormContext } from "react-hook-form";
import type { PlannerSettingsFormValues } from "./plannerSettingsForm";

/** A settings-only field (PRD FR-12): sign-up never asks it, and it starts off. */
export function AutoGenerateToggle() {
    const { register } = useFormContext<PlannerSettingsFormValues>();

    return (
        <label className="flex cursor-pointer items-start justify-between gap-4">
            <span className="flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground">Build next week's plan automatically</span>
                <span className="text-sm text-muted-foreground">
                    Your plan for the coming week is ready before it starts. You can still regenerate or swap meals.
                </span>
            </span>
            {/* A native checkbox styled as a switch, so keyboard and screen readers work without extra code. */}
            <input
                type="checkbox"
                role="switch"
                className="relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-divider transition-colors duration-150 before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-surface before:shadow-sm before:transition-transform before:duration-150 checked:bg-primary checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:before:transition-none"
                {...register("isAutoGenerateEnabled")}
            />
        </label>
    );
}
