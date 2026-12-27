import {
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentUserId } from '../../auth/decorators/current-user-id.decorator';
import { PlannedMealsService } from './planned-meals.service';

@Controller('api/planner/meal-plans/:id/meals/:mealId')
export class PlannedMealsController {
  constructor(private readonly plannedMealsService: PlannedMealsService) {}

  @Post('toggle-consumed')
  @HttpCode(200)
  toggleMealConsumed(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
  ): Promise<boolean> {
    return this.plannedMealsService.toggleMealConsumed({
      userId,
      mealPlanId: id,
      mealId,
    });
  }
}
