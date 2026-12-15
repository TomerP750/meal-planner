import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { PlannerSettingsController } from './planner-settings.controller';
import type { PlannerSettingsResponse, UpdatePlannerSettingsDto } from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';

const plannerSettings: PlannerSettingsResponse = {
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  avoidedAllergens: [],
  avoidedCatalogFoodIds: [],
  weeklyBudget: '500',
  isAutoGenerateEnabled: false,
};

// The service's rules are covered in planner-settings.service.spec.ts. These tests check that
// the signed-in user's id and the body reach the service.
describe('PlannerSettingsController', () => {
  let controller: PlannerSettingsController;
  let plannerSettingsService: jest.Mocked<Pick<PlannerSettingsService, 'getByUserId' | 'update'>>;

  beforeEach(async () => {
    plannerSettingsService = {
      getByUserId: jest.fn<PlannerSettingsService['getByUserId']>().mockResolvedValue(plannerSettings),
      update: jest.fn<PlannerSettingsService['update']>().mockResolvedValue(plannerSettings),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlannerSettingsController],
      providers: [{ provide: PlannerSettingsService, useValue: plannerSettingsService }],
    }).compile();

    controller = module.get(PlannerSettingsController);
  });

  it('gets the signed-in user’s settings', async () => {
    await expect(controller.getMine(USER_ID)).resolves.toEqual(plannerSettings);
    expect(plannerSettingsService.getByUserId).toHaveBeenCalledWith(USER_ID);
  });

  it('updates the signed-in user’s settings with the sent body', async () => {
    const changes: UpdatePlannerSettingsDto = { varietyStyle: 'MEAL_PREP' };

    await expect(controller.update(USER_ID, changes)).resolves.toEqual(plannerSettings);
    expect(plannerSettingsService.update).toHaveBeenCalledWith(USER_ID, changes);
  });
});
