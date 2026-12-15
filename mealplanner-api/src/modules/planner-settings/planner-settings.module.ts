import { Module } from '@nestjs/common';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerSettingsRepository } from './planner-settings.repository';
import { PlannerSettingsService } from './planner-settings.service';

@Module({
  controllers: [PlannerSettingsController],
  providers: [PlannerSettingsService, PlannerSettingsRepository],
})
export class PlannerSettingsModule {}
