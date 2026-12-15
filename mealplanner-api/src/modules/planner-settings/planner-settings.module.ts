import { Module } from '@nestjs/common';
import { NutritionTargetsController } from './nutrition-targets.controller';
import { NutritionTargetsRepository } from './nutrition-targets.repository';
import { NutritionTargetsService } from './nutrition-targets.service';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerSettingsRepository } from './planner-settings.repository';
import { PlannerSettingsService } from './planner-settings.service';

// Everything the planner reads about how to build a plan: eating style, budget, and daily targets.
@Module({
  controllers: [PlannerSettingsController, NutritionTargetsController],
  providers: [
    PlannerSettingsService,
    PlannerSettingsRepository,
    NutritionTargetsService,
    NutritionTargetsRepository,
  ],
})
export class PlannerSettingsModule {}
