import { LeafIcon } from "lucide-react";

type LoadingPageProps = {
    /** What the app is doing, such as "Creating your account…". */
    message?: string;
};

/**
 * Full-screen overlay for long actions the user started and must wait for (signing up,
 * generating a plan). Pages and data loading use skeletons instead.
 */
export function LoadingPage({ message = "Loading..." }: LoadingPageProps) {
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
            <p className="text-lg font-medium tracking-wide text-foreground">{message}</p>
        </div>
    );
}
