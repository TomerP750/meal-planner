import { PageSkeleton } from "../../shared/ui/Skeleton/PageSkeleton";

/** Simple loading placeholder for signed-out pages (landing, sign-in, sign-up), which have no navbar. */
export function GuestPageSkeleton() {
    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-8">
            <PageSkeleton label="Loading…" />
        </div>
    );
}
