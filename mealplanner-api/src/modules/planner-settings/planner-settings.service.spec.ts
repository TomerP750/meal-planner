import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from './dto/planner-settings.dto';
import { PlannerSettingsRepository } from './planner-settings.repository';
import type { PlannerSettingsResponse, UpdatePlannerSettingsDto } from './planner-settings.schemas';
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

const expectedPlannerSettings: PlannerSettingsResponse = {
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
  avoidedCatalogFoodIds: [APPLE_ID],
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

  /** Makes the mocked update return the stored settings with the changes applied. */
  function mockUpdateApplying(changes: UpdatePlannerSettingsDto): void {
    const { weeklyBudget, avoidedCatalogFoodIds, ...otherChanges } = changes;
    plannerSettingsRepository.updateByUserId.mockResolvedValue({
      ...storedPlannerSettings,
      ...otherChanges,
      ...(weeklyBudget === undefined ? {} : { weeklyBudget: new Prisma.Decimal(weeklyBudget) }),
      ...(avoidedCatalogFoodIds === undefined
        ? {}
        : { avoidedCatalogFoods: avoidedCatalogFoodIds.map((id) => ({ id })) }),
    });
  }

  describe('getByUserId', () => {
    it('returns the targets and eating style, without foods to avoid, ids or timestamps', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(expectedPlannerSettings);
      expect(plannerSettingsRepository.findByUserId).toHaveBeenCalledWith(USER_ID);
    });

    it('rejects with not found when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('saves only the sent eating-style fields and returns the updated settings', async () => {
      const changes: UpdatePlannerSettingsDto = { mealsPerDay: 5, includeSnack: true };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('replaces the avoided foods with the sent list after checking they are in the catalog', async () => {
      const changes: UpdatePlannerSettingsDto = { avoidedAllergens: [], avoidedCatalogFoodIds: [ORANGE_ID] };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(foodsService.assertCatalogFoodsExist).toHaveBeenCalledWith([ORANGE_ID]);
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('rejects avoided foods that are not in the catalog, and writes nothing', async () => {
      foodsService.assertCatalogFoodsExist.mockRejectedValue(new BadRequestException());

      await expect(service.update(USER_ID, { avoidedCatalogFoodIds: [ORANGE_ID] })).rejects.toThrow(
        BadRequestException,
      );
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('turns on automatic weekly generation', async () => {
      const changes: UpdatePlannerSettingsDto = { isAutoGenerateEnabled: true };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('saves a calorie change that still matches the stored macros within 10%', async () => {
      const changes: UpdatePlannerSettingsDto = { targetKcal: 2500 };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
    });

    it('accepts calories and macros changed together when they add up', async () => {
      // 4 × 180 + 4 × 300 + 9 × 100 = 2820 kcal.
      const changes: UpdatePlannerSettingsDto = { targetKcal: 2800, proteinG: 180, carbsG: 300, fatG: 100 };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
    });

    it('rejects a calorie change that no longer matches the stored macros, and writes nothing', async () => {
      await expect(service.update(USER_ID, { targetKcal: 3000 })).rejects.toThrow(BadRequestException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('rejects with not found and writes nothing when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.update(USER_ID, { mealsPerDay: 5 })).rejects.toThrow(NotFoundException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });
});
