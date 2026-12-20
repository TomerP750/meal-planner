import { PageSkeleton } from "../../../../shared/ui/Skeleton/PageSkeleton";

/** Loading placeholder for a settings page while its code or data loads. */
export function SettingsPageSkeleton() {
    return <PageSkeleton label="Loading your settings…" />;
}

/** Shown when a settings page couldn't load its data. */
export function SettingsLoadError() {
    return (
        <p role="alert" className="rounded-2xl bg-danger-surface p-5 text-sm font-medium text-danger">
            Your settings couldn't be loaded. Please refresh the page to try again.
        </p>
    );
}
