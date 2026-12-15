import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  updatePlannerSettingsSchema,
  type PlannerSettingsResponse,
  type UpdatePlannerSettingsDto,
} from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

// One settings row per user, so routes take no id: the user comes from the session.
@Controller('api/planner/settings')
export class PlannerSettingsController {
  constructor(private readonly plannerSettingsService: PlannerSettingsService) {}

  @Get()
  getMine(@CurrentUserId() userId: string): Promise<PlannerSettingsResponse> {
    return this.plannerSettingsService.getByUserId(userId);
  }

  @Patch()
  update(
    @CurrentUserId() userId: string,
    @Body({ schema: updatePlannerSettingsSchema }) body: UpdatePlannerSettingsDto,
  ): Promise<PlannerSettingsResponse> {
    return this.plannerSettingsService.update(userId, body);
  }
}
