import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MACROS_MISMATCH_MESSAGE, macrosMatchKcal } from '@mealplanner/shared';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithFoods } from './dto/planner-settings.dto';
import type {
  BodyMeasurementsDto,
  PlannerSettingsDto,
  TargetsEstimateDto,
  UpdatePlannerSettingsDto,
} from './planner-settings.schemas';
import { PlannerSettingsRepository } from './planner-settings.repository';
import {
  ACTIVITY_FACTORS,
  TARGETS_ESTIMATE_METHOD_VERSION,
  calculateMaintenanceKcal,
  calculateRestingKcal,
  suggestMacros,
} from './utils/targets-estimate.helpers';

// Planner settings are created at sign-up (UsersRepository.create), one per user, so there is no create here.
@Injectable()
export class PlannerSettingsService {
  constructor(
    private readonly plannerSettingsRepository: PlannerSettingsRepository,
    private readonly foodsService: FoodsService,
  ) {}

  async getByUserId(userId: string): Promise<PlannerSettingsDto> {
    const plannerSettings = await this.findByUserIdOrThrow(userId);
    return toPlannerSettingsDto(plannerSettings);
  }

  /**
   * The settings row as stored, for server-side use such as meal plan generation, which
   * needs the exact Decimal budget and the avoided and favorite food ids. Never return it from a route.
   * @throws NotFoundException when the user has no settings.
   */
  findForPlanning(userId: string): Promise<PlannerSettingsWithFoods> {
    return this.findByUserIdOrThrow(userId);
  }

  /**
   * Updates the sections sent, each as a whole, and returns the full settings. Sent
   * targets must add up (kcal ≈ 4P + 4C + 9F within 10%, PRD FR-2); user values are
   * never adjusted to make them fit. Sent foodsToAvoid and favoriteFoodIds replace the
   * stored ones, and a food put on one list leaves the other.
   * @throws NotFoundException when the user has no settings.
   * @throws BadRequestException when the macros do not match the calories,
   * or an avoided or favorite food is not in the catalog.
   */
  async update(userId: string, changes: UpdatePlannerSettingsDto): Promise<PlannerSettingsDto> {
    const storedPlannerSettings = await this.findByUserIdOrThrow(userId);
    if (changes.nutritionTargets) {
      assertMacrosMatchKcal(changes.nutritionTargets);
    }
    if (changes.foodsToAvoid) {
      await this.foodsService.assertCatalogFoodsExist(changes.foodsToAvoid.catalogFoodIds);
    }
    if (changes.favoriteFoodIds) {
      await this.foodsService.assertCatalogFoodsExist(changes.favoriteFoodIds);
    }
    const updatedPlannerSettings = await this.plannerSettingsRepository.updateByUserId(
      userId,
      withoutFoodsOnBothLists(changes, storedPlannerSettings),
    );
    return toPlannerSettingsDto(updatedPlannerSettings);
  }

  /**
   * Suggests daily targets from body measurements (PRD FR-3): Mifflin–St Jeor resting
   * energy × activity factor = maintenance calories, with default macros. Saves nothing
   * and applies no deficit or surplus, whatever the goal; the user confirms or edits.
   */
  estimateTargets(measurements: BodyMeasurementsDto): TargetsEstimateDto {
    const restingKcal = calculateRestingKcal(measurements);
    const maintenanceKcal = calculateMaintenanceKcal(restingKcal, measurements.activityLevel);
    return {
      methodVersion: TARGETS_ESTIMATE_METHOD_VERSION,
      restingKcal,
      activityFactor: ACTIVITY_FACTORS[measurements.activityLevel],
      maintenanceKcal,
      suggestedTargets: { targetKcal: maintenanceKcal, ...suggestMacros(maintenanceKcal, measurements.weightKg) },
    };
  }

  private async findByUserIdOrThrow(userId: string): Promise<PlannerSettingsWithFoods> {
    const plannerSettings = await this.plannerSettingsRepository.findByUserId(userId);
    if (!plannerSettings) {
      throw new NotFoundException('Planner settings not found');
    }
    return plannerSettings;
  }
}

type DailyTargets = Pick<NonNullable<UpdatePlannerSettingsDto['nutritionTargets']>, 'targetKcal' | 'proteinG' | 'carbsG' | 'fatG'>;

function assertMacrosMatchKcal({ targetKcal, proteinG, carbsG, fatG }: DailyTargets): void {
  if (!macrosMatchKcal(targetKcal, proteinG, carbsG, fatG)) {
    throw new BadRequestException(MACROS_MISMATCH_MESSAGE);
  }
}

/**
 * Keeps a food from being both avoided and a favorite: the list that was sent wins, and the
 * food leaves the other one. When both are sent (the settings page sends every section),
 * avoiding wins.
 */
function withoutFoodsOnBothLists(
  changes: UpdatePlannerSettingsDto,
  { avoidedAllergens, avoidedCatalogFoods, favoriteCatalogFoods }: PlannerSettingsWithFoods,
): UpdatePlannerSettingsDto {
  const { foodsToAvoid, favoriteFoodIds } = changes;
  const avoidedIds = foodsToAvoid?.catalogFoodIds ?? avoidedCatalogFoods.map(({ id }) => id);
  const favoriteIds = favoriteFoodIds ?? favoriteCatalogFoods.map(({ id }) => id);
  if (!avoidedIds.some((id) => favoriteIds.includes(id))) {
    return changes;
  }
  if (foodsToAvoid) {
    return { ...changes, favoriteFoodIds: favoriteIds.filter((id) => !avoidedIds.includes(id)) };
  }
  if (favoriteFoodIds) {
    const catalogFoodIds = avoidedIds.filter((id) => !favoriteIds.includes(id));
    return { ...changes, foodsToAvoid: { allergens: avoidedAllergens, catalogFoodIds } };
  }
  return changes;
}

// Groups the row's columns into the settings sections.
function toPlannerSettingsDto({
  goalType,
  targetKcal,
  proteinG,
  carbsG,
  fatG,
  mealsPerDay,
  includeSnack,
  dietType,
  varietyStyle,
  avoidedAllergens,
  avoidedCatalogFoods,
  favoriteCatalogFoods,
  weeklyBudget,
  isAutoGenerateEnabled,
}: PlannerSettingsWithFoods): PlannerSettingsDto {
  return {
    nutritionTargets: { goalType, targetKcal, proteinG, carbsG, fatG },
    eatingStyle: { mealsPerDay, includeSnack, dietType, varietyStyle },
    foodsToAvoid: {
      allergens: avoidedAllergens,
      catalogFoodIds: avoidedCatalogFoods.map(({ id }) => id),
    },
    favoriteFoodIds: favoriteCatalogFoods.map(({ id }) => id),
    // Money leaves the API as a decimal string so no precision is lost.
    weeklyBudget: weeklyBudget.toString(),
    isAutoGenerateEnabled,
  };
}
