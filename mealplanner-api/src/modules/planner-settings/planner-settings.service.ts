import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MACROS_MISMATCH_MESSAGE, macrosMatchKcal } from '@mealplanner/shared';
import type { PlannerSettings } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from './dto/planner-settings.dto';
import type {
  BodyMeasurementsDto,
  PlannerSettingsResponse,
  TargetsEstimateResponse,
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

  async getByUserId(userId: string): Promise<PlannerSettingsResponse> {
    const plannerSettings = await this.findByUserIdOrThrow(userId);
    return toPlannerSettingsResponse(plannerSettings);
  }

  /**
   * Updates only the fields sent and returns the full settings. The targets after
   * the change must still add up (kcal ≈ 4P + 4C + 9F within 10%, PRD FR-2); user
   * values are never adjusted to make them fit. A sent list of avoided foods
   * replaces the stored one.
   * @throws NotFoundException when the user has no settings.
   * @throws BadRequestException when the merged macros do not match the calories,
   * or an avoided food is not in the catalog.
   */
  async update(userId: string, changes: UpdatePlannerSettingsDto): Promise<PlannerSettingsResponse> {
    const storedPlannerSettings = await this.findByUserIdOrThrow(userId);
    assertMacrosMatchKcal({ ...storedPlannerSettings, ...changes });
    if (changes.avoidedCatalogFoodIds) {
      await this.foodsService.assertCatalogFoodsExist(changes.avoidedCatalogFoodIds);
    }
    const updatedPlannerSettings = await this.plannerSettingsRepository.updateByUserId(userId, changes);
    return toPlannerSettingsResponse(updatedPlannerSettings);
  }

  /**
   * Suggests daily targets from body measurements (PRD FR-3): Mifflin–St Jeor resting
   * energy × activity factor = maintenance calories, with default macros. Saves nothing
   * and applies no deficit or surplus, whatever the goal; the user confirms or edits.
   */
  estimateTargets(measurements: BodyMeasurementsDto): TargetsEstimateResponse {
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

  private async findByUserIdOrThrow(userId: string): Promise<PlannerSettingsWithAvoidedFoods> {
    const plannerSettings = await this.plannerSettingsRepository.findByUserId(userId);
    if (!plannerSettings) {
      throw new NotFoundException('Planner settings not found');
    }
    return plannerSettings;
  }
}

type DailyTargets = Pick<PlannerSettings, 'targetKcal' | 'proteinG' | 'carbsG' | 'fatG'>;

function assertMacrosMatchKcal({ targetKcal, proteinG, carbsG, fatG }: DailyTargets): void {
  if (!macrosMatchKcal(targetKcal, proteinG, carbsG, fatG)) {
    throw new BadRequestException(MACROS_MISMATCH_MESSAGE);
  }
}

function toPlannerSettingsResponse({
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
  weeklyBudget,
  isAutoGenerateEnabled,
}: PlannerSettingsWithAvoidedFoods): PlannerSettingsResponse {
  return {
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
    avoidedCatalogFoodIds: avoidedCatalogFoods.map(({ id }) => id),
    // Money leaves the API as a decimal string so no precision is lost.
    weeklyBudget: weeklyBudget.toString(),
    isAutoGenerateEnabled,
  };
}
