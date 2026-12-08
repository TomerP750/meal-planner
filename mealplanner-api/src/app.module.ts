import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { FoodsModule } from './foods/foods.module';
import { NutritionTargetsModule } from './nutrition-targets/nutrition-targets.module';
import { WeeklyMealPlansModule } from './weekly-meal-plans/weekly-meal-plans.module';

@Module({
  imports: [
    UsersModule,
    NutritionTargetsModule,
    FoodsModule,
    WeeklyMealPlansModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
