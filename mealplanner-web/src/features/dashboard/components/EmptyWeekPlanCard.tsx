import { CalendarPlus, Sparkles } from "lucide-react";
import { Button } from "../../../shared/ui/Button/Button";

/** Shown when the week in view has no meal plan: a short message and the button that generates one. */
export function EmptyWeekPlanCard() {
    return (
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-12 text-center shadow-card">
            <CalendarPlus aria-hidden="true" size={40} strokeWidth={1.5} className="text-primary" />
            <div className="flex flex-col gap-1">
                <h2 className="text-xl font-semibold">No meal plan has been generated yet</h2>
                <p className="text-muted-foreground">Click the button to generate one.</p>
            </div>
            {/* No handler yet: generation comes with the LLM work. */}
            <Button variant="primary">
                <Sparkles aria-hidden="true" size={18} />
                Generate plan
            </Button>
        </section>
    );
}
