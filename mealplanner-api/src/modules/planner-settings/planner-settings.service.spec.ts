import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from './dto/planner-settings.dto';
import { PlannerSettingsRepository } from './planner-settings.repository';
import type { PlannerSettingsDto, UpdatePlannerSettingsDto } from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const APPLE_ID = '00000000-0000-4000-8000-000000000101';
const ORANGE_ID = '00000000-0000-4000-8000-000000000104';

// Targets: 4 × 150 + 4 × 250 + 9 × 89 = 2401 kcal, within 10% of 2400.
const storedPlannerSettings: PlannerSettingsWithAvoidedFoods = {
  id: '00000000-0000-4000-8000-000000000010',
  userId: USER_ID,
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  avoidedAllergens: ['GLUTEN'],
  avoidedCatalogFoods: [{ id: APPLE_ID }],
  weeklyBudget: new Prisma.Decimal('350.5'),
  isAutoGenerateEnabled: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const expectedPlannerSettings: PlannerSettingsDto = {
  nutritionTargets: { goalType: 'MAINTAIN', targetKcal: 2400, proteinG: 150, carbsG: 250, fatG: 89 },
  eatingStyle: { mealsPerDay: 4, includeSnack: false, dietType: 'OMNIVORE', varietyStyle: 'VARIETY' },
  foodsToAvoid: { allergens: ['GLUTEN'], catalogFoodIds: [APPLE_ID] },
  weeklyBudget: '350.5',
  isAutoGenerateEnabled: false,
};

describe('PlannerSettingsService', () => {
  let service: PlannerSettingsService;
  let plannerSettingsRepository: jest.Mocked<Pick<PlannerSettingsRepository, 'findByUserId' | 'updateByUserId'>>;
  let foodsService: jest.Mocked<Pick<FoodsService, 'assertCatalogFoodsExist'>>;

  beforeEach(async () => {
    plannerSettingsRepository = {
      findByUserId: jest.fn<PlannerSettingsRepository['findByUserId']>().mockResolvedValue(storedPlannerSettings),
      updateByUserId: jest.fn<PlannerSettingsRepository['updateByUserId']>(),
    };
    foodsService = {
      assertCatalogFoodsExist: jest.fn<FoodsService['assertCatalogFoodsExist']>().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlannerSettingsService,
        { provide: PlannerSettingsRepository, useValue: plannerSettingsRepository },
        { provide: FoodsService, useValue: foodsService },
      ],
    }).compile();

    service = module.get(PlannerSettingsService);
  });

  /** Makes the mocked update return the stored row with the sent sections written to its columns. */
  function mockUpdateApplying({
    nutritionTargets,
    eatingStyle,
    foodsToAvoid,
    weeklyBudget,
    isAutoGenerateEnabled,
  }: UpdatePlannerSettingsDto): void {
    plannerSettingsRepository.updateByUserId.mockResolvedValue({
      ...storedPlannerSettings,
      ...nutritionTargets,
      ...eatingStyle,
      ...(isAutoGenerateEnabled === undefined ? {} : { isAutoGenerateEnabled }),
      ...(weeklyBudget === undefined ? {} : { weeklyBudget: new Prisma.Decimal(weeklyBudget) }),
      ...(foodsToAvoid === undefined
        ? {}
        : {
            avoidedAllergens: foodsToAvoid.allergens,
            avoidedCatalogFoods: foodsToAvoid.catalogFoodIds.map((id) => ({ id })),
          }),
    });
  }

  describe('getByUserId', () => {
    it('returns the settings grouped into sections, without ids or timestamps', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(expectedPlannerSettings);
      expect(plannerSettingsRepository.findByUserId).toHaveBeenCalledWith(USER_ID);
    });

    it('rejects with not found when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('saves the sent eating style section and returns the updated settings', async () => {
      const changes: UpdatePlannerSettingsDto = {
        eatingStyle: { mealsPerDay: 5, includeSnack: true, dietType: 'OMNIVORE', varietyStyle: 'VARIETY' },
      };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('replaces the foods to avoid with the sent section after checking the foods are in the catalog', async () => {
      const changes: UpdatePlannerSettingsDto = { foodsToAvoid: { allergens: [], catalogFoodIds: [ORANGE_ID] } };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(foodsService.assertCatalogFoodsExist).toHaveBeenCalledWith([ORANGE_ID]);
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('rejects avoided foods that are not in the catalog, and writes nothing', async () => {
      foodsService.assertCatalogFoodsExist.mockRejectedValue(new BadRequestException());

      await expect(
        service.update(USER_ID, { foodsToAvoid: { allergens: [], catalogFoodIds: [ORANGE_ID] } }),
      ).rejects.toThrow(BadRequestException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('turns on automatic weekly generation', async () => {
      const changes: UpdatePlannerSettingsDto = { isAutoGenerateEnabled: true };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('saves new targets whose macros add up to the calories', async () => {
      // 4 × 180 + 4 × 300 + 9 × 100 = 2820 kcal.
      const changes: UpdatePlannerSettingsDto = {
        nutritionTargets: { goalType: 'GAIN_MUSCLE', targetKcal: 2800, proteinG: 180, carbsG: 300, fatG: 100 },
      };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
    });

    it('rejects targets whose macros do not add up to the calories, and writes nothing', async () => {
      const changes: UpdatePlannerSettingsDto = {
        nutritionTargets: { ...expectedPlannerSettings.nutritionTargets, targetKcal: 3000 },
      };

      await expect(service.update(USER_ID, changes)).rejects.toThrow(BadRequestException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('rejects with not found and writes nothing when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.update(USER_ID, { isAutoGenerateEnabled: true })).rejects.toThrow(NotFoundException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });
});
