import { Check, Copy, X, type LucideIcon } from "lucide-react";
import { useCopyToClipboard, type CopyStatus } from "../../../shared/hooks/useCopyToClipboard";
import type { DashboardMeal } from "../types/dashboard";
import { buildMealCopyText } from "../utils/mealText";

const STATUS_DISPLAY: Record<CopyStatus, { icon: LucideIcon; title: string; announcement: string; className: string }> = {
    idle: { icon: Copy, title: "Copy as text", announcement: "", className: "border-divider text-muted-foreground hover:border-primary hover:text-primary" },
    copied: { icon: Check, title: "Copied", announcement: "Meal copied", className: "border-primary text-primary" },
    failed: { icon: X, title: "Couldn't copy", announcement: "Couldn't copy the meal. Try again.", className: "border-danger text-danger" },
};

type CopyMealButtonProps = {
    meal: DashboardMeal;
    slotLabel: string;
};

export function CopyMealButton({ meal, slotLabel }: CopyMealButtonProps) {
    const { copyStatus, copyText } = useCopyToClipboard();
    const { icon: Icon, title, announcement, className } = STATUS_DISPLAY[copyStatus];

    return (
        <>
            <button
                type="button"
                aria-label={`Copy ${slotLabel.toLowerCase()} as text`}
                title={title}
                onClick={() => copyText(buildMealCopyText(meal))}
                className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-surface transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${className}`}
            >
                <Icon aria-hidden="true" size={16} />
            </button>
            <span role="status" className="sr-only">
                {announcement}
            </span>
        </>
    );
}
