import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import type { MealPlanResponse, MealPlanSummaryResponse } from './meal-plans.schemas';
import { MealPlansService } from './meal-plans.service';

@Controller('api/planner/meal-plans')
export class MealPlansController {
  constructor(private readonly mealPlansService: MealPlansService) {}

  @Get()
  list(@CurrentUserId() userId: string): Promise<MealPlanSummaryResponse[]> {
    return this.mealPlansService.listSaved(userId);
  }

  @Get(':id')
  getById(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MealPlanResponse> {
    return this.mealPlansService.getById(userId, id);
  }

  @Post(':id/save')
  @HttpCode(200)
  save(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<MealPlanResponse> {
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

  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.mealPlansService.delete(userId, id);
  }
}
