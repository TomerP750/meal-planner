/** "line" stands in for text; "card" for a card or tile, matching their surface and shadow. */
type SkeletonShape = "line" | "card";

const SHAPE_CLASS_NAMES: Record<SkeletonShape, string> = {
    line: "rounded-lg bg-divider",
    card: "rounded-2xl bg-surface shadow-card",
};

type SkeletonProps = {
    shape?: SkeletonShape;
    /**
     * Size only, as Tailwind classes, such as "h-32" or "h-5 w-80 max-w-full". Color and radius
     * come from `shape`: two classes for the same property would win by stylesheet order, not by
     * the order written here.
     */
    className?: string;
};

/**
 * A pulsing placeholder block shown while content loads. Decorative only: the container
 * around it announces the loading state (role="status" or aria-busy).
 */
export function Skeleton({ shape = "line", className = "" }: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={`animate-pulse motion-reduce:animate-none ${SHAPE_CLASS_NAMES[shape]} ${className}`}
        />
    );
}
