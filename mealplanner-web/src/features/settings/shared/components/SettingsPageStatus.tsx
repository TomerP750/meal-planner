/** Loading placeholder for a settings page while its data loads: a title and two section cards. */
export function SettingsPageSkeleton() {
    return (
        <div role="status" aria-busy="true" className="flex w-full flex-col gap-6">
            <span className="sr-only">Loading your settings…</span>
            <div aria-hidden="true" className="flex flex-col gap-2">
                <div className="h-9 w-56 animate-pulse rounded-lg bg-divider motion-reduce:animate-none" />
                <div className="h-5 w-80 max-w-full animate-pulse rounded-lg bg-divider motion-reduce:animate-none" />
            </div>
            <div aria-hidden="true" className="h-56 animate-pulse rounded-2xl bg-surface shadow-card motion-reduce:animate-none" />
            <div aria-hidden="true" className="h-40 animate-pulse rounded-2xl bg-surface shadow-card motion-reduce:animate-none" />
        </div>
    );
}

/** Shown when a settings page couldn't load its data. */
export function SettingsLoadError() {
    return (
        <p role="alert" className="rounded-2xl bg-danger-surface p-5 text-sm font-medium text-danger">
            Your settings couldn't be loaded. Please refresh the page to try again.
        </p>
    );
}
