import { Controller } from '@nestjs/common';
import { WeeklyMealPlansService } from './weekly-meal-plans.service';

@Controller('weekly-meal-plans')
export class WeeklyMealPlansController {
  constructor(
    private readonly weeklyMealPlansService: WeeklyMealPlansService,
  ) {}
}
