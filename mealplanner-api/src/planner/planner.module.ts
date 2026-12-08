import { Module } from '@nestjs/common';
import { SettingsModule } from './settings/settings.module';
import { FoodsModule } from './foods/foods.module';
import { BudgetModule } from './budget/budget.module';
import { MealPlansModule } from './meal-plans/meal-plans.module';

@Module({
  imports: [SettingsModule, FoodsModule, BudgetModule, MealPlansModule],
})
export class PlannerModule {}
