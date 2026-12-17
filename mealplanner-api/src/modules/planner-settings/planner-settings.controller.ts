import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  bodyMeasurementsSchema,
  updatePlannerSettingsSchema,
  type BodyMeasurementsDto,
  type PlannerSettingsDto,
  type TargetsEstimateResponse,
  type UpdatePlannerSettingsDto,
} from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

// One settings row per user, so routes take no id: the user comes from the session.
@Controller('api/planner/settings')
export class PlannerSettingsController {
  constructor(private readonly plannerSettingsService: PlannerSettingsService) {}

  @Get()
  getMine(@CurrentUserId() userId: string): Promise<PlannerSettingsDto> {
    return this.plannerSettingsService.getByUserId(userId);
  }

  @Patch()
  updateMine(
    @CurrentUserId() userId: string,
    @Body({ schema: updatePlannerSettingsSchema }) body: UpdatePlannerSettingsDto,
  ): Promise<PlannerSettingsDto> {
    return this.plannerSettingsService.update(userId, body);
  }

  // Public: the sign-up wizard (goal step) asks for an estimate before the account exists. Saves nothing.
  @Public()
  @Post('estimate-targets')
  @HttpCode(200)
  estimateTargets(@Body({ schema: bodyMeasurementsSchema }) body: BodyMeasurementsDto): TargetsEstimateResponse {
    return this.plannerSettingsService.estimateTargets(body);
  }
}
