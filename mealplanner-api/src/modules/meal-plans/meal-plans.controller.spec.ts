import { beforeEach, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { MealGenerationService } from './meal-generation/meal-generation.service';
import { MealPlansController } from './meal-plans.controller';
import { MealPlansService } from './meal-plans.service';

describe('MealPlansController', () => {
  let controller: MealPlansController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MealPlansController],
      providers: [
        { provide: MealPlansService, useValue: {} },
        { provide: MealGenerationService, useValue: {} },
      ],
    }).compile();

    controller = module.get<MealPlansController>(MealPlansController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
