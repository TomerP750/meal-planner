import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../../shared/ui/Button/Button";
import { Skeleton } from "../../../shared/ui/Skeleton/Skeleton";
import plannerService from "../../planner/api/plannerService";
import { CATALOG_FOODS_QUERY_KEY, PLANNER_SETTINGS_QUERY_KEY } from "../../planner/constants/queryKeys";
import { AvoidedFoodsSection } from "../components/AvoidedFoodsSection";
import { FavoriteFoodsSection } from "../components/FavoriteFoodsSection";
import { MyFoodsTabs, type MyFoodsTab } from "../components/MyFoodsTabs";

export default function MyFoodsPage() {
    const [searchParams] = useSearchParams();
    const activeTab: MyFoodsTab = searchParams.get("tab") === "avoided" ? "avoided" : "favorites";

    const catalogQuery = useQuery({
        queryKey: CATALOG_FOODS_QUERY_KEY,
        queryFn: plannerService.getCatalogFoods,
    });
    const settingsQuery = useQuery({
        queryKey: PLANNER_SETTINGS_QUERY_KEY,
        queryFn: plannerService.getPlannerSettings,
    });

    const hasLoadError = catalogQuery.isLoadingError || settingsQuery.isLoadingError;
    const isLoading = !hasLoadError && (catalogQuery.isPending || settingsQuery.isPending);

    function retryLoading() {
        if (catalogQuery.isLoadingError) catalogQuery.refetch();
        if (settingsQuery.isLoadingError) settingsQuery.refetch();
    }

    return (
        <div className="space-y-6 pb-16">
            <header>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My foods</h1>
                <p className="mt-1 text-muted-foreground">
                    Tell the planner what you love and what to leave out. Changes apply to new meals.
                </p>
            </header>

            {isLoading && (
                <div role="status" aria-label="Loading your foods">
                    <Skeleton shape="card" className="h-80" />
                </div>
            )}

            {hasLoadError && (
                <div className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
                    <p role="alert" className="font-medium text-danger">
                        We couldn't load your foods. Check your connection and try again.
                    </p>
                    <Button
                        variant="secondary"
                        isLoading={catalogQuery.isFetching || settingsQuery.isFetching}
                        onClick={retryLoading}
                    >
                        Try again
                    </Button>
                </div>
            )}

            {catalogQuery.data && settingsQuery.data && (
                <>
                    <MyFoodsTabs
                        activeTab={activeTab}
                        foodCounts={{
                            favorites: settingsQuery.data.favoriteFoodIds.length,
                            avoided: settingsQuery.data.foodsToAvoid.catalogFoodIds.length,
                        }}
                    />
                    {activeTab === "favorites" ? (
                        <FavoriteFoodsSection catalogFoods={catalogQuery.data} settings={settingsQuery.data} />
                    ) : (
                        <AvoidedFoodsSection catalogFoods={catalogQuery.data} settings={settingsQuery.data} />
                    )}
                </>
            )}
        </div>
    );
}
