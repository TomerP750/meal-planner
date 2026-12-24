import { useRef } from "react";
import { Link } from "react-router-dom";
import { AccountScreen } from "./AccountScreen";
import { useBottomNavItems } from "./useBottomNavItems";
import { Avatar } from "../../../shared/ui/Avatar/Avatar";
import { useAuth } from "../../../features/auth/context/AuthContext";

function getTabClassName(isActive: boolean): string {
    return `flex size-full flex-col items-center justify-center gap-1 text-xs transition-colors duration-200 hover:text-primary-strong focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none ${isActive ? "font-bold text-primary-strong" : "font-medium text-muted-foreground"}`;
}

/** App-style tab bar fixed to the bottom of the screen; replaces the navbar links and account menu below the lg breakpoint. */
export function BottomNav() {
    const { user } = useAuth();
    const items = useBottomNavItems();
    const accountScreenRef = useRef<HTMLDialogElement>(null);

    return (
        <>
            <nav
                aria-label="Bottom navigation"
                className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-surface lg:hidden"
            >
                <ul className="mx-auto flex h-16 max-w-lg">
                    {items.map(({ to, label, icon: Icon, isActive }) => (
                        <li key={to} className="min-w-0 flex-1">
                            <Link to={to} aria-current={isActive ? "page" : undefined} className={getTabClassName(isActive)}>
                                <Icon aria-hidden="true" className="shrink-0" size={22} strokeWidth={1.75} />
                                {label}
                            </Link>
                        </li>
                    ))}
                    {user && (
                        <li className="min-w-0 flex-1">
                            <button
                                type="button"
                                aria-haspopup="dialog"
                                aria-label={`Account menu for ${user.firstName} ${user.lastName}`}
                                onClick={() => accountScreenRef.current?.showModal()}
                                className={`${getTabClassName(false)} cursor-pointer`}
                            >
                                <Avatar imageUrl={user.avatarUrl} firstName={user.firstName} lastName={user.lastName} size="sm" />
                                <span className="max-w-full truncate px-1">{user.firstName}</span>
                            </button>
                        </li>
                    )}
                </ul>
            </nav>
            {/* Outside the nav: hiding an open modal at lg (rotating a tablet) would leave the page blocked. */}
            <AccountScreen dialogRef={accountScreenRef} />
        </>
    );
}
