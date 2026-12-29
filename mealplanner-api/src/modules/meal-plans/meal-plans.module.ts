import { Module } from '@nestjs/common';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { FoodsModule } from '../foods/foods.module';
import { PlannerSettingsModule } from '../planner-settings/planner-settings.module';
import { MealGenerationService } from './meal-generation/meal-generation.service';
import { MealSwapper } from './meal-generation/meal-swapper';
import { PlanningDataLoader } from './meal-generation/planning-data-loader';
import { WeekGenerator } from './meal-generation/week-generator';
import { MealFeedbackController } from './meal-feedback/meal-feedback.controller';
import { MealFeedbackRepository } from './meal-feedback/meal-feedback.repository';
import { MealFeedbackService } from './meal-feedback/meal-feedback.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';
import { PlannedMealsController } from './planned-meals/planned-meals.controller';
import { PlannedMealsRepository } from './planned-meals/planned-meals.repository';
import { PlannedMealsService } from './planned-meals/planned-meals.service';

@Module({
  // Generation reads the user's planner settings and the allowed catalog foods, and calls the LLM.
  imports: [LlmModule, FoodsModule, PlannerSettingsModule],
  controllers: [
    MealPlansController,
    PlannedMealsController,
    MealFeedbackController,
  ],
  providers: [
    MealPlansService,
    MealGenerationService,
    WeekGenerator,
    MealSwapper,
    PlanningDataLoader,
    PlannedMealsService,
    MealFeedbackService,
    MealPlansRepository,
    PlannedMealsRepository,
    MealFeedbackRepository,
  ],
  exports: [MealPlansService],
})
export class MealPlansModule {}
