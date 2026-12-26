import { Module } from '@nestjs/common';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { FoodsModule } from '../foods/foods.module';
import { PlannerSettingsModule } from '../planner-settings/planner-settings.module';
import { AiMealPlansService } from './ai/ai-meal-plans.service';
import { MealSwapper } from './ai/meal-swapper';
import { PromptDataLoader } from './ai/prompt-data-loader';
import { WeekGenerator } from './ai/week-generator';
import { MealFeedbackController } from './meal-feedback/meal-feedback.controller';
import { MealFeedbackRepository } from './meal-feedback/meal-feedback.repository';
import { MealFeedbackService } from './meal-feedback/meal-feedback.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

@Module({
  // Generation reads the user's planner settings and the allowed catalog foods, and calls the LLM.
  imports: [LlmModule, FoodsModule, PlannerSettingsModule],
  controllers: [MealPlansController, MealFeedbackController],
  providers: [
    MealPlansService,
    AiMealPlansService,
    WeekGenerator,
    MealSwapper,
    PromptDataLoader,
    MealFeedbackService,
    MealPlansRepository,
    MealFeedbackRepository,
  ],
})
export class MealPlansModule {}
