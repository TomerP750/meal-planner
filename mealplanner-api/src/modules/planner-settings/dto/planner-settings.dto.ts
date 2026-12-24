import type { Prisma } from '../../../generated/prisma/client';

// Loads the ids of the avoided and favorite catalog foods with the settings row; their
// names and details come from the catalog endpoint.
export const catalogFoodIdsInclude = {
  avoidedCatalogFoods: { select: { id: true } },
  favoriteCatalogFoods: { select: { id: true } },
} satisfies Prisma.PlannerSettingsInclude;

export type PlannerSettingsWithFoods = Prisma.PlannerSettingsGetPayload<{
  include: typeof catalogFoodIdsInclude;
}>;
