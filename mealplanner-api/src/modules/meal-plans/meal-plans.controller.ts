import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { LlmRateLimit } from '../../common/throttling';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  generateMealPlanSchema,
  swapMealSchema,
  weekStartDateParamSchema,
  type GenerateMealPlanDto,
  type MealPlanByWeekDto,
  type MealPlanDto,
  type SwapMealDto,
} from './meal-plans.schemas';
import { AiMealPlansService } from './ai/ai-meal-plans.service';
import { MealPlansService } from './meal-plans.service';

@Controller('api/planner/meal-plans')
export class MealPlansController {
  constructor(
    private readonly mealPlansService: MealPlansService,
    private readonly aiMealPlansService: AiMealPlansService,
  ) {}

  // Declared before ':id' so "week" is never read as a plan id.
  @Get('week/:weekStartDate')
  getByWeek(
    @CurrentUserId() userId: string,
    @Param('weekStartDate', { schema: weekStartDateParamSchema }) weekStartDate: string,
  ): Promise<MealPlanByWeekDto> {
    return this.mealPlansService.getByWeek(userId, weekStartDate);
  }

  @Get(':id')
  getById(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MealPlanDto> {
    return this.mealPlansService.getById(userId, id);
  }

  @LlmRateLimit()
  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body({ schema: generateMealPlanSchema }) body: GenerateMealPlanDto,
  ): Promise<MealPlanDto> {
    return this.aiMealPlansService.generatePlan(userId, body.weekStartDate);
  }

  @LlmRateLimit()
  @Post(':id/regenerate')
  @HttpCode(200)
  regenerate(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<MealPlanDto> {
    return this.aiMealPlansService.regeneratePlan(userId, id);
  }

  @Post(':id/save')
  @HttpCode(200)
  save(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<MealPlanDto> {
    return this.mealPlansService.save(userId, id);
  }

  @Post(':id/meals/:mealId/toggle-consumed')
  @HttpCode(200)
  toggleMealConsumed(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
  ): Promise<boolean> {
    return this.mealPlansService.toggleMealConsumed({ userId, mealPlanId: id, mealId });
  }

  @LlmRateLimit()
  @Post(':id/meals/:mealId/swap')
  @HttpCode(200)
  swapMeal(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
    @Body({ schema: swapMealSchema }) body: SwapMealDto,
  ): Promise<MealPlanDto> {
    return this.aiMealPlansService.swapMeal({ userId, mealPlanId: id, mealId, today: body.today });
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.mealPlansService.delete(userId, id);
  }
}
