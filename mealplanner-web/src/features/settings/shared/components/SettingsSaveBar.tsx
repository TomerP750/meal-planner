import { Button } from "../../../../shared/ui/Button/Button";

type SettingsSaveBarProps = {
    isPending: boolean;
    isError: boolean;
    onDiscard: () => void;
};

/** Shown while a settings form has unsaved changes; stays at the bottom of the screen so Save is always in reach. */
export function SettingsSaveBar({ isPending, isError, onDiscard }: SettingsSaveBarProps) {
    return (
        <div className="sticky bottom-20 z-30 flex flex-col gap-3 rounded-2xl border border-divider bg-surface p-4 shadow-card lg:bottom-4 sm:flex-row sm:items-center sm:justify-between">
            {isError ? (
                <p role="alert" className="text-sm font-medium text-danger">
                    Your changes couldn't be saved. Please try again.
                </p>
            ) : (
                <p role="status" className="text-sm font-medium text-foreground">
                    You have unsaved changes.
                </p>
            )}
            <div className="flex gap-3">
                <Button variant="secondary" onClick={onDiscard} disabled={isPending}>
                    Discard
                </Button>
                <Button type="submit" isLoading={isPending}>
                    Save changes
                </Button>
            </div>
        </div>
    );
}
