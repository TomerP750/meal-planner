import { Module } from '@nestjs/common';
import { LlmModule } from '../../infrastructure/llm/llm.module';
import { AiMealPlansService } from './ai-meal-plans.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

@Module({
  imports: [LlmModule],
  controllers: [MealPlansController],
  providers: [MealPlansService, AiMealPlansService, MealPlansRepository],
})
export class MealPlansModule {}
