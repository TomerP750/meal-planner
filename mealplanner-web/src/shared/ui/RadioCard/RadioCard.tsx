import type { ComponentPropsWithRef } from "react";

type RadioCardProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
    label: string;
    description?: string;
};

/**
 * A native radio styled as a selectable card. Group several with the same `name` inside a
 * <fieldset> with a <legend>; arrow keys move between them like any radio group.
 */
export function RadioCard({ label, description, className = "", ...props }: RadioCardProps) {
    return (
        <label
            className={`group flex cursor-pointer items-start gap-3 rounded-xl border border-input-border bg-transparent p-4 transition-colors duration-150 hover:border-primary hover:not-has-checked:bg-primary/10 has-checked:border-primary has-checked:bg-primary/15 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:border-transparent has-disabled:bg-disabled motion-reduce:transition-none ${className}`}
        >
            <input type="radio" className="sr-only" {...props} />

            {/* Radio indicator: an empty ring, filled with a solid primary dot when checked. */}
            <span
                aria-hidden="true"
                className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-input-border bg-transparent group-has-checked:border-primary"
            >
                <span className="size-2 rounded-full bg-primary opacity-0 group-has-checked:opacity-100" />
            </span>

            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">{label}</span>
                {description && <span className="text-sm text-muted-foreground">{description}</span>}
            </span>
        </label>
    );
}
