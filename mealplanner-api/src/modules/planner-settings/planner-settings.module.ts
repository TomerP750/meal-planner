import { Module } from '@nestjs/common';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerSettingsService } from './planner-settings.service';

@Module({
  controllers: [PlannerSettingsController],
  providers: [PlannerSettingsService],
})
export class PlannerSettingsModule {}
