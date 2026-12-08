import { Controller } from '@nestjs/common';
import { MealPlansService } from './meal-plans.service';

@Controller('planner/meal-plans')
export class MealPlansController {
  constructor(private readonly mealPlansService: MealPlansService) {}
}
