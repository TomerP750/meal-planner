import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentUserId } from '../../auth/decorators/current-user-id.decorator';
import { MealFeedbackService } from './meal-feedback.service';
import { rateMealSchema, type RateMealDto } from '../meal-plans.schemas';

@Controller('api/planner/meal-plans/:id/meals/:mealId')
export class MealFeedbackController {
  constructor(private readonly mealFeedbackService: MealFeedbackService) {}

  @Post('rate')
  @HttpCode(204)
  rateMeal(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mealId', ParseUUIDPipe) mealId: string,
    @Body({ schema: rateMealSchema }) body: RateMealDto,
  ): Promise<void> {
    return this.mealFeedbackService.rateMeal({
      userId,
      mealPlanId: id,
      mealId,
      rating: body.rating,
    });
  }
}
