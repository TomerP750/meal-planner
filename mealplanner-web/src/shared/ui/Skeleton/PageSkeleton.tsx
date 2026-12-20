import { Skeleton } from "./Skeleton";

type PageSkeletonProps = {
    /** Read by screen readers, such as "Loading your settings…". */
    label: string;
};

/** Generic loading placeholder for a page: a title, a subtitle and two cards. */
export function PageSkeleton({ label }: PageSkeletonProps) {
    return (
        <div role="status" aria-busy="true" className="flex w-full flex-col gap-6">
            <span className="sr-only">{label}</span>
            <div className="flex flex-col gap-2">
                <Skeleton className="h-9 w-56" />
                <Skeleton className="h-5 w-80 max-w-full" />
            </div>
            <Skeleton shape="card" className="h-56" />
            <Skeleton shape="card" className="h-40" />
        </div>
    );
}
