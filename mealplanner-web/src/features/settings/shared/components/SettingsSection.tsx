import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type SettingsSectionProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    children: ReactNode;
};

/** One group of settings: heading and description on the left (top on small screens), fields on the right. */
export function SettingsSection({ title, description, icon: Icon, children }: SettingsSectionProps) {
    const titleId = useId();

    return (
        <section
            aria-labelledby={titleId}
            className="grid gap-5 rounded-2xl bg-surface p-5 shadow-card sm:p-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10"
        >
            <header className="flex flex-col gap-1.5">
                <h2 id={titleId} className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0 text-primary" />
                    {title}
                </h2>
                <p className="text-sm text-muted-foreground">{description}</p>
            </header>
            <div className="min-w-0">{children}</div>
        </section>
    );
}
