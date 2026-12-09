import { useId } from "react";
import type { ReactNode } from "react";

type FieldsetProps = {
    legend: string;
    /** Helper text under the legend. */
    hint?: string;
    /** Shows a star after the legend. Also pass `required` to the group's inputs, so screen readers announce it. */
    required?: boolean;
    error?: string;
    className?: string;
    children: ReactNode;
};

/** A group of related controls (radio cards, checkboxes) with a legend, optional hint, and error. */
export function Fieldset({ legend, hint, required, error, className = "", children }: FieldsetProps) {
    const id = useId();
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

    return (
        <fieldset aria-describedby={describedBy} className={className}>
            <legend className="mb-3 text-sm font-medium text-foreground">
                {legend}
                {/* Visual marker only; screen readers get "required" from the inputs' attribute. */}
                {required && (
                    <span aria-hidden="true" className="ml-0.5 text-rose-500">
                        *
                    </span>
                )}
            </legend>
            {hint && (
                <p id={hintId} className="-mt-2 mb-3 text-sm text-muted-foreground">
                    {hint}
                </p>
            )}
            {children}
            {error && (
                <p id={errorId} className="mt-2 text-sm text-danger">
                    {error}
                </p>
            )}
        </fieldset>
    );
}
