import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { LlmRateLimit } from '../../common/throttling';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  generateMealPlanSchema,
  weekStartDateParamSchema,
  type GenerateMealPlanDto,
  type MealPlanDto,
  type MealPlanSummaryDto,
  type WeeklyMealPlanDto,
} from './meal-plans.schemas';
import { AiMealPlansService } from './generation/ai-meal-plans.service';
import { MealPlansService } from './meal-plans.service';

@Controller('api/planner/meal-plans')
export class MealPlansController {
  constructor(
    private readonly mealPlansService: MealPlansService,
    private readonly aiMealPlansService: AiMealPlansService,
  ) {}

  @Get()
  list(@CurrentUserId() userId: string): Promise<MealPlanSummaryDto[]> {
    return this.mealPlansService.getSavedMealPlans(userId);
  }

  // Declared before ':id' so "week" is never read as a plan id.
  @Get('week/:weekStartDate')
  getByWeek(
    @CurrentUserId() userId: string,
    @Param('weekStartDate', { schema: weekStartDateParamSchema }) weekStartDate: string,
  ): Promise<WeeklyMealPlanDto> {
    return this.mealPlansService.getByWeek(userId, weekStartDate);
  }

  @Get(':id')
  getById(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MealPlanDto> {
    return this.mealPlansService.getById(userId, id);
  }

  // The planner's "Generate weekly meal plan" button: builds and stores a draft for the week.
  @LlmRateLimit()
  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body({ schema: generateMealPlanSchema }) body: GenerateMealPlanDto,
  ): Promise<MealPlanDto> {
    return this.aiMealPlansService.generate(userId, body.weekStartDate);
  }

  // Replaces the plan's meals with new ones from the current settings. No body.
  @LlmRateLimit()
  @Post(':id/regenerate')
  @HttpCode(200)
  regenerate(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<MealPlanDto> {
    return this.aiMealPlansService.regenerate(userId, id);
  }

  @Post(':id/save')
  @HttpCode(200)
  save(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<MealPlanDto> {
    return this.mealPlansService.save(userId, id);
  }

  // The meal card's "eaten" checkbox: flips it and returns the new value (true or false). No body.
  @Post(':id/meals/:mealId/toggle-consumed')
  @HttpCode(200)
  toggleMealConsumed(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
  ): Promise<boolean> {
    return this.mealPlansService.toggleMealConsumed({ userId, mealPlanId: id, mealId });
  }

  // The meal card's "Swap" button: replaces the meal with a new one. No body. Returns the
  // whole plan, since the day's and the week's totals change.
  @LlmRateLimit()
  @Post(':id/meals/:mealId/swap')
  @HttpCode(200)
  swapMeal(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
  ): Promise<MealPlanDto> {
    return this.aiMealPlansService.swapMeal({ userId, mealPlanId: id, mealId });
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.mealPlansService.delete(userId, id);
  }
}
