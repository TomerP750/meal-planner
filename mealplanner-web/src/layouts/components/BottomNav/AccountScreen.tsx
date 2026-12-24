import type { RefObject } from "react";
import { LogOutIcon, XIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useBottomNavItems } from "./useBottomNavItems";
import { useAuth } from "../../../features/auth/context/AuthContext";

const rowClassName =
    "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg px-2 text-left transition-colors duration-150 hover:text-primary-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none";

type AccountScreenProps = {
    dialogRef: RefObject<HTMLDialogElement | null>;
};

/** Full-screen account menu, opened from the avatar tab with `dialogRef.current.showModal()`. */
export function AccountScreen({ dialogRef }: AccountScreenProps) {
    const { user, logout } = useAuth();
    const items = useBottomNavItems();

    if (!user) return null;

    const close = () => dialogRef.current?.close();

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="account-screen-title"
            className="m-0 h-dvh max-h-none w-full max-w-none translate-y-full flex-col gap-6 overflow-y-auto overscroll-contain bg-background p-4 text-foreground transition-[translate,display,overlay] transition-discrete duration-300 ease-out open:flex open:translate-y-0 starting:open:translate-y-full motion-reduce:transition-none sm:p-8"
        >
            <div className="flex items-center justify-between gap-4">
                <h2 id="account-screen-title" className="truncate px-2 text-xl font-bold">
                    {user.firstName} {user.lastName}
                </h2>
                <button
                    type="button"
                    aria-label="Close menu"
                    onClick={close}
                    className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors duration-150 hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                    <XIcon aria-hidden="true" size={24} strokeWidth={1.75} />
                </button>
            </div>

            <ul className="divide-y divide-divider">
                {items.map(({ to, label, icon: Icon, isActive }) => (
                    <li key={to}>
                        <Link
                            to={to}
                            onClick={close}
                            aria-current={isActive ? "page" : undefined}
                            className={`${rowClassName} ${isActive ? "font-bold text-primary-strong" : "font-medium"}`}
                        >
                            <Icon aria-hidden="true" className="shrink-0" size={20} strokeWidth={1.75} />
                            {label}
                        </Link>
                    </li>
                ))}
                <li>
                    <button type="button" onClick={logout} className={`${rowClassName} font-medium`}>
                        <LogOutIcon aria-hidden="true" className="shrink-0" size={20} strokeWidth={1.75} />
                        Sign out
                    </button>
                </li>
            </ul>
        </dialog>
    );
}
