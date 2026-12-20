import { Check, Copy, X, type LucideIcon } from "lucide-react";
import { useCopyToClipboard, type CopyStatus } from "../../../shared/hooks/useCopyToClipboard";

const STATUS_DISPLAY: Record<CopyStatus, { icon: LucideIcon; title: string; className: string }> = {
    idle: { icon: Copy, title: "Copy as text", className: "border-divider text-muted-foreground hover:border-primary hover:text-primary" },
    copied: { icon: Check, title: "Copied", className: "border-primary text-primary" },
    failed: { icon: X, title: "Couldn't copy", className: "border-danger text-danger" },
};

type CopyTextButtonProps = {
    /** Built when clicked, so the text is always current. */
    getText: () => string;
    /** Names the button for screen readers, such as "Copy lunch as text". */
    accessibleLabel: string;
    /** Read out after copying, such as "Meal copied". */
    copiedAnnouncement: string;
    /** Shown next to the icon; without it the button is a round icon button. */
    visibleLabel?: string;
};

/** Copies text for pasting into a food-logging app; the icon turns into a check or a cross to show the result. */
export function CopyTextButton({ getText, accessibleLabel, copiedAnnouncement, visibleLabel }: CopyTextButtonProps) {
    const { copyStatus, copyText } = useCopyToClipboard();
    const { icon: Icon, title, className } = STATUS_DISPLAY[copyStatus];
    const announcements: Record<CopyStatus, string> = {
        idle: "",
        copied: copiedAnnouncement,
        failed: "Couldn't copy. Try again.",
    };
    const shapeClassName = visibleLabel ? "min-h-9 gap-2 px-4 text-sm font-semibold" : "size-9";

    return (
        <>
            <button
                type="button"
                aria-label={accessibleLabel}
                title={title}
                onClick={() => copyText(getText())}
                className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border bg-surface transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${shapeClassName} ${className}`}
            >
                <Icon aria-hidden="true" size={16} />
                {visibleLabel}
            </button>
            <span role="status" className="sr-only">
                {announcements[copyStatus]}
            </span>
        </>
    );
}
