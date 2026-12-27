import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { PlannerSettingsController } from './planner-settings.controller';
import type {
  PlannerSettingsDto,
  UpdatePlannerSettingsDto,
} from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const FOOD_ID = '00000000-0000-4000-8000-000000000101';

const plannerSettings: PlannerSettingsDto = {
  nutritionTargets: {
    goalType: 'MAINTAIN',
    targetKcal: 2400,
    proteinG: 150,
    carbsG: 250,
    fatG: 89,
  },
  eatingStyle: {
    mealsPerDay: 4,
    includeSnack: false,
    dietType: 'OMNIVORE',
    varietyStyle: 'VARIETY',
  },
  foodsToAvoid: { allergens: [], catalogFoodIds: [] },
  favoriteFoodIds: [],
  weeklyBudget: '500',
  isAutoGenerateEnabled: false,
};

// The service's rules are covered in planner-settings.service.spec.ts. These tests check that
// the signed-in user's id and the body reach the service.
describe('PlannerSettingsController', () => {
  let controller: PlannerSettingsController;
  let plannerSettingsService: Mocked<
    Pick<
      PlannerSettingsService,
      'getByUserId' | 'update' | 'addFavoriteFood' | 'removeFavoriteFood'
    >
  >;

  beforeEach(async () => {
    plannerSettingsService = {
      getByUserId: vi
        .fn<PlannerSettingsService['getByUserId']>()
        .mockResolvedValue(plannerSettings),
      update: vi
        .fn<PlannerSettingsService['update']>()
        .mockResolvedValue(plannerSettings),
      addFavoriteFood: vi
        .fn<PlannerSettingsService['addFavoriteFood']>()
        .mockResolvedValue(undefined),
      removeFavoriteFood: vi
        .fn<PlannerSettingsService['removeFavoriteFood']>()
        .mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlannerSettingsController],
      providers: [
        { provide: PlannerSettingsService, useValue: plannerSettingsService },
      ],
    }).compile();

    controller = module.get(PlannerSettingsController);
  });

  it('should return the signed-in user’s settings when asked for them', async () => {
    await expect(controller.getMine(USER_ID)).resolves.toEqual(plannerSettings);
    expect(plannerSettingsService.getByUserId).toHaveBeenCalledWith(USER_ID);
  });

  it('should update the signed-in user’s settings with the sent body when a body is sent', async () => {
    const changes: UpdatePlannerSettingsDto = {
      eatingStyle: {
        ...plannerSettings.eatingStyle,
        varietyStyle: 'MEAL_PREP',
      },
    };

    await expect(controller.updateMine(USER_ID, changes)).resolves.toEqual(
      plannerSettings,
    );
    expect(plannerSettingsService.update).toHaveBeenCalledWith(
      USER_ID,
      changes,
    );
  });

  it('should add the food to the signed-in user’s favorites when its id is posted', async () => {
    await controller.addFavoriteFood(USER_ID, FOOD_ID);

    expect(plannerSettingsService.addFavoriteFood).toHaveBeenCalledWith(
      USER_ID,
      FOOD_ID,
    );
  });

  it('should remove the food from the signed-in user’s favorites when its id is deleted', async () => {
    await controller.removeFavoriteFood(USER_ID, FOOD_ID);

    expect(plannerSettingsService.removeFavoriteFood).toHaveBeenCalledWith(
      USER_ID,
      FOOD_ID,
    );
  });
});
