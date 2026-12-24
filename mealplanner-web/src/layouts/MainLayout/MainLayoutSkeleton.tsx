import { PageSkeleton } from "../../shared/ui/Skeleton/PageSkeleton";
import { Skeleton } from "../../shared/ui/Skeleton/Skeleton";

/**
 * The app's frame while the session is restored on a reload: a navbar bar and a page
 * skeleton, in the same widths and spacing as MainLayout, so nothing jumps when it loads.
 */
export function MainLayoutSkeleton() {
    return (
        <div className="flex min-h-screen flex-col pb-16 lg:pb-0">
            <div className="border-t-4 border-t-primary border-b border-b-border/10 bg-background">
                <div className="mx-auto flex min-h-20 max-w-8xl items-center justify-between gap-4 px-4 py-3 sm:min-h-24 sm:px-8 sm:py-5 lg:px-12">
                    <Skeleton className="h-12 w-32 sm:h-16 sm:w-44" />
                    <Skeleton className="hidden h-10 w-24 lg:block" />
                </div>
            </div>
            <div className="mx-auto w-full max-w-8xl flex-1 px-4 py-8 sm:px-8 lg:px-12">
                <PageSkeleton label="Loading your account…" />
            </div>
            <div className="fixed inset-x-0 bottom-0 border-t border-divider bg-surface lg:hidden">
                <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
                    <Skeleton className="h-9 w-12" />
                    <Skeleton className="h-9 w-12" />
                    <Skeleton className="h-9 w-12" />
                    <Skeleton className="h-9 w-12" />
                    <Skeleton className="size-9" />
                </div>
            </div>
        </div>
    );
}
