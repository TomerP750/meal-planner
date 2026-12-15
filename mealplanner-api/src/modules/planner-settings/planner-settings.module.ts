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
})
export class PlannerSettingsModule {}
