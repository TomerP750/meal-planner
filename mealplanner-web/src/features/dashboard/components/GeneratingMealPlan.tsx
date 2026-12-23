import { LeafIcon } from "lucide-react";

/** A spinning leaf with a label under it, shown while a week's meal plan is being generated. */
export function GeneratingMealPlan() {
    return (
        <div role="status" className="flex min-h-44 flex-col items-center justify-center gap-4">
            <LeafIcon
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-14 animate-spin text-primary motion-reduce:animate-none"
            />
            <p className="text-lg font-semibold">Generating…</p>
        </div>
    );
}
