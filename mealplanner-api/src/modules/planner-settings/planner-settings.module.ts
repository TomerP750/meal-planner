import { Module } from '@nestjs/common';
import { FoodsModule } from '../foods/foods.module';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerSettingsRepository } from './planner-settings.repository';
import { PlannerSettingsService } from './planner-settings.service';

@Module({
  // Editing foods to avoid checks the ids through FoodsService.
  imports: [FoodsModule],
  controllers: [PlannerSettingsController],
  providers: [PlannerSettingsService, PlannerSettingsRepository],
  // Meal plan generation reads the settings through the service; the repository stays private.
  exports: [PlannerSettingsService],
})
export class PlannerSettingsModule {}
