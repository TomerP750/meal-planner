import { LeafIcon } from "lucide-react";

export function MealsUpdatingOverlay() {
    return (
        <div
            role="status"
            aria-label="Updating your meals…"
            className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-surface/75"
        >
            <LeafIcon aria-hidden="true" strokeWidth={1.75} className="size-12 animate-spin text-primary motion-reduce:animate-none" />
        </div>
    );
}
