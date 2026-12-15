import type { Prisma } from '../../../generated/prisma/client';

// Loads the ids of the avoided catalog foods with the settings row; their names
// and details come from the catalog endpoint.
export const avoidedCatalogFoodIdsInclude = {
  avoidedCatalogFoods: { select: { id: true } },
} satisfies Prisma.PlannerSettingsInclude;

export type PlannerSettingsWithAvoidedFoods = Prisma.PlannerSettingsGetPayload<{
  include: typeof avoidedCatalogFoodIdsInclude;
}>;
