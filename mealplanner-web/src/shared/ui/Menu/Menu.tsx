import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type MenuItem = {
    id: string;
    label: string;
    onSelect: () => void;
    icon?: LucideIcon;
    disabled?: boolean;
    variant?: "default" | "danger";
};

type MenuProps = {
    items: MenuItem[];
    trigger: ReactNode;
    /** Accessible name for the trigger; required when `trigger` is icon-only. */
    triggerLabel?: string;
    align?: "start" | "end";
    /** Shown above the items, with a divider line under it, such as the signed-in user's name. */
    header?: ReactNode;
};

const itemVariantClassName = {
    default: "text-foreground [&>svg]:text-muted-foreground",
    danger: "text-danger",
};

export function Menu({ items, trigger, triggerLabel, align = "end", header }: MenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const menuId = useId();

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [isOpen]);

    return (
        <div ref={rootRef} className="relative inline-block">
            <button
                type="button"
                aria-label={triggerLabel}
                aria-expanded={isOpen}
                aria-controls={menuId}
                onClick={() => setIsOpen((open) => !open)}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 cursor-pointer rounded-xl px-3 text-foreground transition-colors duration-150 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none ${isOpen ? "bg-surface" : ""}`}
            >
                {trigger}
            </button>

            {isOpen && (
                <div
                    id={menuId}
                    className={`absolute top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] animate-menu-in rounded-2xl border border-divider bg-surface p-2 text-foreground shadow-card motion-reduce:animate-none ${align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left"}`}
                >
                    {header && (
                        <>
                            <div className="px-2 py-2">{header}</div>
                            <hr className="my-2 border-divider" />
                        </>
                    )}
                    <ul className="flex flex-col gap-1">
                        {items.map(({ id, label, icon: Icon, disabled, variant = "default", onSelect }) => (
                            <li key={id}>
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => {
                                        setIsOpen(false);
                                        onSelect();
                                    }}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-disabled-foreground disabled:no-underline disabled:[&>svg]:text-disabled-foreground ${itemVariantClassName[variant]}`}
                                >
                                    {Icon && <Icon aria-hidden="true" className="shrink-0" size={16} strokeWidth={1.5} />}
                                    {label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
