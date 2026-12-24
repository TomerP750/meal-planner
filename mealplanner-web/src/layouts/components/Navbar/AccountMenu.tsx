import { ChevronDownIcon, LogOutIcon, SlidersHorizontalIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AccountMenuHeader } from "./AccountMenuHeader";
import { Menu } from "../../../shared/ui/Menu/Menu";
import { Avatar } from "../../../shared/ui/Avatar/Avatar";
import { useAuth } from "../../../features/auth/context/AuthContext";

/** The user's avatar as a button that opens their account menu. */
export function AccountMenu() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    if (!user) return null;

    const items = [
        { id: "planner-settings", label: "Planner settings", icon: SlidersHorizontalIcon, onSelect: () => navigate("/settings/planner") },
        { id: "sign-out", label: "Sign out", icon: LogOutIcon, onSelect: logout },
    ];

    return (
        <Menu
            trigger={
                <>
                    <Avatar imageUrl={user.avatarUrl} firstName={user.firstName} lastName={user.lastName} />
                    <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" size={18} strokeWidth={2} />
                </>
            }
            triggerLabel={`Account menu for ${user.firstName} ${user.lastName}`}
            header={<AccountMenuHeader firstName={user.firstName} lastName={user.lastName} />}
            items={items}
        />
    );
}
