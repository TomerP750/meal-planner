import { useState } from "react";
import { CheckIcon, CircleAlertIcon, InfoIcon, PlusIcon, SearchIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useFormContext, useWatch } from "react-hook-form";
import { ALLERGENS, type EatingStyleDto, type FoodsToAvoidDto } from "@mealplanner/shared";
import { Button } from "../../../../shared/ui/Button/Button";
import { Input } from "../../../../shared/ui/Input/Input";
import { Skeleton } from "../../../../shared/ui/Skeleton/Skeleton";
import plannerService from "../../api/plannerService";
import { CATALOG_FOODS_QUERY_KEY } from "../../constants/queryKeys";
import { ALLERGEN_LABELS } from "../constants/optionLabels";

/** Any form that holds foods to avoid at `foodsToAvoid`; it reads the diet from `eatingStyle`. */
type FoodsToAvoidFormSlice = { foodsToAvoid: FoodsToAvoidDto; eatingStyle: EatingStyleDto };

const legendClassName = "mb-3 text-sm font-medium text-foreground";
const hintClassName = "-mt-2 mb-3 text-sm text-muted-foreground";
const MAX_RESULTS = 6;

export function FoodsToAvoidFields() {
    const { register, control, setValue } = useFormContext<FoodsToAvoidFormSlice>();
    const [query, setQuery] = useState("");

    const [dietType, avoidedAllergens = [], avoidedIds = []] = useWatch({
        control,
        name: ["eatingStyle.dietType", "foodsToAvoid.allergens", "foodsToAvoid.catalogFoodIds"],
    });

    const catalogQuery = useQuery({
        queryKey: CATALOG_FOODS_QUERY_KEY,
        queryFn: plannerService.getCatalogFoods,
    });
    const catalogFoods = catalogQuery.data ?? [];

    // Foods that fit the chosen diet (all foods if none was picked).
    const dietFoods = catalogFoods.filter((food) => !dietType || food.dietTypes.includes(dietType));
    const hasAvoidedAllergen = (food: (typeof dietFoods)[number]) =>
        food.allergens.some((allergen) => avoidedAllergens.includes(allergen));

    const removedByAllergens = dietFoods.filter(hasAvoidedAllergen);
    const avoidedFoods = dietFoods.filter((food) => avoidedIds.includes(food.id) && !hasAvoidedAllergen(food));
    // What the planner may use: fits the diet, no avoided allergen, not avoided by name.
    const availableFoods = dietFoods.filter((food) => !hasAvoidedAllergen(food) && !avoidedIds.includes(food.id));

    const missingGroups = [
        !availableFoods.some((food) => food.category === "PROTEIN") && "protein",
        !availableFoods.some((food) => food.category === "CARBOHYDRATE") && "carb",
    ].filter(Boolean);

    const search = query.trim().toLowerCase();
    const results = search
        ? availableFoods.filter((food) => food.name.toLowerCase().includes(search)).slice(0, MAX_RESULTS)
        : [];

    const avoidFood = (foodId: string) => {
        setValue("foodsToAvoid.catalogFoodIds", [...avoidedIds, foodId], { shouldDirty: true });
        setQuery("");
    };
    const stopAvoiding = (foodId: string) =>
        setValue(
            "foodsToAvoid.catalogFoodIds",
            avoidedIds.filter((id) => id !== foodId),
            { shouldDirty: true },
        );

    return (
        <div className="flex flex-col gap-8">
            <p className="flex items-start gap-2 rounded-lg bg-primary/10 p-3 text-sm text-foreground">
                <TriangleAlertIcon aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>
                    <span className="font-semibold">Choose carefully.</span> Only leave out foods you really can't
                    or won't eat.
                </span>
            </p>

            <fieldset>
                <legend className={legendClassName}>Allergens to avoid</legend>
                <p className={hintClassName}>Tick any you need to avoid. Most people leave these empty.</p>
                <div className="flex flex-wrap gap-2">
                    {ALLERGENS.map((allergen) => (
                        <label
                            key={allergen}
                            className="group inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-input-border bg-transparent px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary hover:not-has-checked:bg-primary/10 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none"
                        >
                            <input
                                type="checkbox"
                                value={allergen}
                                className="sr-only"
                                {...register("foodsToAvoid.allergens")}
                            />
                            <CheckIcon aria-hidden="true" size={14} strokeWidth={2.5} className="hidden group-has-checked:block" />
                            {ALLERGEN_LABELS[allergen]}
                        </label>
                    ))}
                </div>

                {removedByAllergens.length > 0 && (
                    <p className="mt-3 text-sm text-muted-foreground">
                        Leaves out: {removedByAllergens.map((food) => food.name).join(", ")}
                    </p>
                )}
            </fieldset>

            <fieldset>
                <legend className={legendClassName}>Anything else you don't eat?</legend>
                <p className={hintClassName}>Optional. Search for single foods to leave out.</p>

                <div className="relative">
                    <Input
                        label="Search foods"
                        type="search"
                        icon={SearchIcon}
                        autoComplete="off"
                        placeholder="e.g. tuna"
                        disabled={!catalogQuery.data}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        className="[&>label]:sr-only"
                    />

                    {search && (
                        <ul
                            aria-label="Matching foods"
                            className="mt-2 flex flex-col divide-y divide-divider overflow-hidden rounded-xl border border-divider bg-surface"
                        >
                            {results.length === 0 ? (
                                <li className="px-4 py-3 text-sm text-muted-foreground">No foods match "{query.trim()}".</li>
                            ) : (
                                results.map((food) => (
                                    <li key={food.id}>
                                        <button
                                            type="button"
                                            onClick={() => avoidFood(food.id)}
                                            className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm text-foreground hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-none"
                                        >
                                            {food.name}
                                            <span className="inline-flex items-center gap-1 text-primary">
                                                <PlusIcon aria-hidden="true" size={14} />
                                                Avoid
                                            </span>
                                        </button>
                                    </li>
                                ))
                            )}
                        </ul>
                    )}
                </div>

                {avoidedFoods.length > 0 && (
                    <ul aria-label="Foods you avoid" className="mt-3 flex flex-wrap gap-2">
                        {avoidedFoods.map((food) => (
                            <li
                                key={food.id}
                                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-accent pr-1 pl-3.5 text-sm font-medium text-accent-foreground"
                            >
                                {food.name}
                                <button
                                    type="button"
                                    onClick={() => stopAvoiding(food.id)}
                                    aria-label={`Stop avoiding ${food.name}`}
                                    className="flex size-7 items-center justify-center rounded-full hover:bg-surface focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    <XIcon aria-hidden="true" size={14} />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </fieldset>

            <div aria-live="polite" className="flex flex-col gap-3">
                {catalogQuery.isPending ? (
                    <div role="status" aria-label="Loading the food list">
                        <Skeleton className="h-5 w-80 max-w-full" />
                    </div>
                ) : catalogQuery.isLoadingError ? (
                    <div className="flex flex-col items-start gap-2">
                        <p role="alert" className="text-sm font-medium text-danger">
                            We couldn't load the food list, so you can't search for foods right now.
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            isLoading={catalogQuery.isFetching}
                            onClick={() => catalogQuery.refetch()}
                        >
                            Try again
                        </Button>
                    </div>
                ) : missingGroups.length > 0 ? (
                    <p className="flex items-start gap-2 rounded-lg bg-warning-surface p-3 text-sm text-warning">
                        <CircleAlertIcon aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                        No {missingGroups.join(" or ")} foods are left for your plans. Remove an allergen or food
                        so we can build your meals.
                    </p>
                ) : (
                    <p className="text-sm text-foreground">
                        <span className="font-semibold text-primary">{availableFoods.length}</span> of{" "}
                        {dietFoods.length} foods that fit your diet are available for your plans.
                    </p>
                )}
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                    <InfoIcon aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
                    A planning filter based on our food list, not a medical or allergy guarantee.
                </p>
            </div>
        </div>
    );
}
