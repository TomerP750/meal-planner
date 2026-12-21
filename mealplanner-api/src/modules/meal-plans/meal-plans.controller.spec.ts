import { beforeEach, describe, expect, it } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { AiMealPlansService } from './ai-meal-plans.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansService } from './meal-plans.service';

describe('MealPlansController', () => {
  let controller: MealPlansController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MealPlansController],
      providers: [
        { provide: MealPlansService, useValue: {} },
        { provide: AiMealPlansService, useValue: {} },
      ],
    }).compile();

    controller = module.get<MealPlansController>(MealPlansController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
