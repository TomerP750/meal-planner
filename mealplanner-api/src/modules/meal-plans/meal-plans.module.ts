import { Module } from '@nestjs/common';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { FoodsModule } from '../foods/foods.module';
import { PlannerSettingsModule } from '../planner-settings/planner-settings.module';
import { AiMealPlansService } from './ai-meal-plans.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

@Module({
  // Generation reads the user's planner settings and the allowed catalog foods, and calls the LLM.
  imports: [LlmModule, FoodsModule, PlannerSettingsModule],
  controllers: [MealPlansController],
  providers: [MealPlansService, AiMealPlansService, MealPlansRepository],
})
export class MealPlansModule {}
