import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { RulerIcon, TargetIcon, type LucideIcon } from "lucide-react";
import plannerService from "../../../features/planner/api/plannerService";
import { BODY_MEASUREMENTS_QUERY_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../../features/planner/constants/queryKeys";
import { GOAL_OPTIONS } from "../../../features/planner/shared/constants/optionLabels";
import { Skeleton } from "../../../shared/ui/Skeleton/Skeleton";

const MISSING_VALUE = "—";

type AccountStatProps = {
    icon: LucideIcon;
    label: string;
    isLoading: boolean;
    children: ReactNode;
};

/** One small labelled value in the account menu, such as the goal. */
function AccountStat({ icon: Icon, label, isLoading, children }: AccountStatProps) {
    return (
        <div className="flex min-w-0 flex-col gap-1 rounded-lg border border-divider px-2.5 py-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon aria-hidden="true" className="shrink-0" size={14} strokeWidth={1.5} />
                {label}
            </span>
            {isLoading ? (
                <Skeleton className="h-5 w-16" />
            ) : (
                <span className="truncate text-sm font-medium">{children}</span>
            )}
        </div>
    );
}

type AccountMenuHeaderProps = {
    firstName: string;
    lastName: string;
};

/**
 * Top of the account menu: the user's name, then their goal and body measurements.
 * It mounts only while the menu is open, so the data loads on the first open and
 * comes from the settings pages' cache after that.
 */
export function AccountMenuHeader({ firstName, lastName }: AccountMenuHeaderProps) {
    const settingsQuery = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });
    const bodyQuery = useQuery({
        queryKey: BODY_MEASUREMENTS_QUERY_KEY,
        queryFn: plannerService.getBodyMeasurements,
    });

    const goalType = settingsQuery.data?.nutritionTargets.goalType;
    const body = bodyQuery.data;

    return (
        <div className="flex flex-col gap-3" aria-busy={settingsQuery.isPending || bodyQuery.isPending}>
            <p className="truncate font-semibold">
                {firstName} {lastName}
            </p>
            <div className="grid grid-cols-2 gap-2">
                <AccountStat icon={TargetIcon} label="Goal" isLoading={settingsQuery.isPending}>
                    {goalType ? GOAL_OPTIONS[goalType].label : MISSING_VALUE}
                </AccountStat>
                <AccountStat icon={RulerIcon} label="Body" isLoading={bodyQuery.isPending}>
                    {body ? `${body.heightCm} cm · ${body.weightKg} kg` : MISSING_VALUE}
                </AccountStat>
            </div>
        </div>
    );
}
