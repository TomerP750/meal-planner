import { LeafIcon } from "lucide-react";

export function LoadingPage() {
    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-overlay/10 px-4 text-center"
        >
            <LeafIcon
                aria-hidden="true"
                className="size-14 animate-spin text-primary motion-reduce:animate-none sm:size-16"
                strokeWidth={1.5}
            />
            <p className="text-lg font-medium tracking-wide text-foreground">Loading...</p>
        </div>
    );
}
