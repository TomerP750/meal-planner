import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FAVORITE_FOODS_MAX, MACROS_MISMATCH_MESSAGE, macrosMatchKcal } from '@mealplanner/shared';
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
   * never adjusted to make them fit. Sent foodsToAvoid replace the stored ones, and a
   * food that becomes avoided is no longer a favorite.
   * @throws NotFoundException when the user has no settings.
   * @throws BadRequestException when the macros do not match the calories,
   * or an avoided food is not in the catalog.
   */
  async update(userId: string, changes: UpdatePlannerSettingsDto): Promise<PlannerSettingsDto> {
    await this.findByUserIdOrThrow(userId);
    if (changes.nutritionTargets) {
      assertMacrosMatchKcal(changes.nutritionTargets);
    }
    if (changes.foodsToAvoid) {
      await this.foodsService.assertCatalogFoodsExist(changes.foodsToAvoid.catalogFoodIds);
    }
    const updatedPlannerSettings = await this.plannerSettingsRepository.updateByUserId(userId, changes);
    return toPlannerSettingsDto(updatedPlannerSettings);
  }

  /**
   * Makes a catalog food a favorite and stops avoiding it. Does nothing when it already is one.
   * @throws NotFoundException when the user has no settings.
   * @throws BadRequestException when the food is not in the catalog or the favorites are full.
   */
  async addFavoriteFood(userId: string, catalogFoodId: string): Promise<void> {
    const { favoriteCatalogFoods } = await this.findByUserIdOrThrow(userId);
    if (favoriteCatalogFoods.some(({ id }) => id === catalogFoodId)) return;
    if (favoriteCatalogFoods.length >= FAVORITE_FOODS_MAX) {
      throw new BadRequestException(`You can have up to ${FAVORITE_FOODS_MAX} favorite foods`);
    }
    await this.foodsService.assertCatalogFoodsExist([catalogFoodId]);
    await this.plannerSettingsRepository.addFavoriteFood(userId, catalogFoodId);
  }

  /**
   * Takes a food off the favorites. Does nothing when it is not one.
   * @throws NotFoundException when the user has no settings.
   */
  async removeFavoriteFood(userId: string, catalogFoodId: string): Promise<void> {
    await this.findByUserIdOrThrow(userId);
    await this.plannerSettingsRepository.removeFavoriteFood(userId, catalogFoodId);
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
