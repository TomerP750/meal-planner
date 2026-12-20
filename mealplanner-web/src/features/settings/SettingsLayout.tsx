import { Suspense } from "react";
import { PersonStandingIcon, ShieldIcon, SlidersHorizontalIcon, UserIcon, type LucideIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { SettingsPageSkeleton } from "./shared/components/SettingsPageStatus";

type SettingsTab = { to: string; label: string; icon: LucideIcon };

const SETTINGS_TABS: readonly SettingsTab[] = [
    { to: "/settings/planner", label: "Planner", icon: SlidersHorizontalIcon },
    { to: "/settings/body", label: "Body measurements", icon: PersonStandingIcon },
    { to: "/settings/account", label: "Account", icon: UserIcon },
    { to: "/settings/security", label: "Security", icon: ShieldIcon },
];

const tabClassName =
    "flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground motion-reduce:transition-none";

/** /settings/*: a row of tabs at the top, the chosen settings page below it. */
export function SettingsLayout() {
    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            {/* Scrolls sideways on narrow screens instead of wrapping. */}
            <nav
                aria-label="Settings"
                className="w-full overflow-x-auto rounded-2xl bg-linear-to-r from-primary to-primary-strong p-1.5 shadow-card"
            >
                <ul className="flex gap-1">
                    {SETTINGS_TABS.map(({ to, label, icon: Icon }) => (
                        <li key={to} className="flex-1">
                            <NavLink
                                to={to}
                                className={({ isActive }) =>
                                    `${tabClassName} ${isActive ? "bg-primary-foreground/20 font-semibold text-primary-foreground" : "text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground"}`
                                }
                            >
                                <Icon aria-hidden="true" size={18} strokeWidth={1.75} className="shrink-0" />
                                {label}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>

            <div className="min-w-0">
                <Suspense fallback={<SettingsPageSkeleton />}>
                    <Outlet />
                </Suspense>
            </div>
        </div>
    );
}
