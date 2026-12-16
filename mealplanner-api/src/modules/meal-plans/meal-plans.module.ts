import { Module } from '@nestjs/common';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansRepository } from './meal-plans.repository';
import { MealPlansService } from './meal-plans.service';

@Module({
  controllers: [MealPlansController],
  providers: [MealPlansService, MealPlansRepository],
})
export class MealPlansModule {}
