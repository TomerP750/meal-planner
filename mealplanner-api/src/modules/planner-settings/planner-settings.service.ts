import { Injectable, NotFoundException } from '@nestjs/common';
import type { PlannerSettings } from '../../generated/prisma/client';
import type { PlannerSettingsDto, UpdatePlannerSettingsDto } from './planner-settings.schemas';
import { PlannerSettingsRepository } from './planner-settings.repository';

// Planner settings are created at sign-up (UsersRepository.create), one per user, so there is no create here.
@Injectable()
export class PlannerSettingsService {
  constructor(private readonly plannerSettingsRepository: PlannerSettingsRepository) {}

  async getByUserId(userId: string): Promise<PlannerSettingsDto> {
    const plannerSettings = await this.findByUserIdOrThrow(userId);
    return toPlannerSettingsDto(plannerSettings);
  }

  /** Updates only the fields sent and returns the full eating style. 404 if the user has none. */
  async update(userId: string, data: UpdatePlannerSettingsDto): Promise<PlannerSettingsDto> {
    await this.findByUserIdOrThrow(userId);
    const updatedPlannerSettings = await this.plannerSettingsRepository.updateByUserId(userId, data);
    return toPlannerSettingsDto(updatedPlannerSettings);
  }

  private async findByUserIdOrThrow(userId: string): Promise<PlannerSettings> {
    const plannerSettings = await this.plannerSettingsRepository.findByUserId(userId);
    if (!plannerSettings) {
      throw new NotFoundException('Planner settings not found');
    }
    return plannerSettings;
  }
}

function toPlannerSettingsDto({
  mealsPerDay,
  includeSnack,
  dietType,
  varietyStyle,
  weeklyBudget,
}: PlannerSettings): PlannerSettingsDto {
  // Money leaves the API as a decimal string so no precision is lost.
  return { mealsPerDay, includeSnack, dietType, varietyStyle, weeklyBudget: weeklyBudget.toString() };
}
