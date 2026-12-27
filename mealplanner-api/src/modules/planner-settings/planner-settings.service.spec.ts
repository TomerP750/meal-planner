import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { FAVORITE_FOODS_MAX } from '@mealplanner/shared';
import { Prisma } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import {
  PlannerSettingsRepository,
  type PlannerSettingsEntity,
} from './planner-settings.repository';
import type {
  PlannerSettingsDto,
  UpdatePlannerSettingsDto,
} from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const APPLE_ID = '00000000-0000-4000-8000-000000000101';
const ORANGE_ID = '00000000-0000-4000-8000-000000000104';
const BANANA_ID = '00000000-0000-4000-8000-000000000105';

// Targets: 4 × 150 + 4 × 250 + 9 × 89 = 2401 kcal, within 10% of 2400.
const storedPlannerSettings: PlannerSettingsEntity = {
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
  favoriteCatalogFoods: [{ id: BANANA_ID }],
  weeklyBudget: new Prisma.Decimal('350.5'),
  isAutoGenerateEnabled: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const expectedPlannerSettings: PlannerSettingsDto = {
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
  foodsToAvoid: { allergens: ['GLUTEN'], catalogFoodIds: [APPLE_ID] },
  favoriteFoodIds: [BANANA_ID],
  weeklyBudget: '350.5',
  isAutoGenerateEnabled: false,
};

describe('PlannerSettingsService', () => {
  let service: PlannerSettingsService;
  let plannerSettingsRepository: Mocked<
    Pick<
      PlannerSettingsRepository,
      | 'findByUserId'
      | 'updateByUserId'
      | 'addFavoriteFood'
      | 'removeFavoriteFood'
    >
  >;
  let foodsService: Mocked<Pick<FoodsService, 'assertCatalogFoodsExist'>>;

  beforeEach(async () => {
    plannerSettingsRepository = {
      findByUserId: vi
        .fn<PlannerSettingsRepository['findByUserId']>()
        .mockResolvedValue(storedPlannerSettings),
      updateByUserId: vi.fn<PlannerSettingsRepository['updateByUserId']>(),
      addFavoriteFood: vi
        .fn<PlannerSettingsRepository['addFavoriteFood']>()
        .mockResolvedValue(undefined),
      removeFavoriteFood: vi
        .fn<PlannerSettingsRepository['removeFavoriteFood']>()
        .mockResolvedValue(undefined),
    };
    foodsService = {
      assertCatalogFoodsExist: vi
        .fn<FoodsService['assertCatalogFoodsExist']>()
        .mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlannerSettingsService,
        {
          provide: PlannerSettingsRepository,
          useValue: plannerSettingsRepository,
        },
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
      ...(weeklyBudget === undefined
        ? {}
        : { weeklyBudget: new Prisma.Decimal(weeklyBudget) }),
      ...(foodsToAvoid === undefined
        ? {}
        : {
            avoidedAllergens: foodsToAvoid.allergens,
            avoidedCatalogFoods: foodsToAvoid.catalogFoodIds.map((id) => ({
              id,
            })),
          }),
    });
  }

  describe('getByUserId', () => {
    it('should return the settings grouped into sections, without ids or timestamps, when the user has settings', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(
        expectedPlannerSettings,
      );
      expect(plannerSettingsRepository.findByUserId).toHaveBeenCalledWith(
        USER_ID,
      );
    });

    it('should throw NotFoundException when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should save the eating style section and return the updated settings when only that section is sent', async () => {
      const changes: UpdatePlannerSettingsDto = {
        eatingStyle: {
          mealsPerDay: 5,
          includeSnack: true,
          dietType: 'OMNIVORE',
          varietyStyle: 'VARIETY',
        },
      };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({
        ...expectedPlannerSettings,
        ...changes,
      });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(
        USER_ID,
        changes,
      );
    });

    it('should replace the foods to avoid with the sent section when the foods are in the catalog', async () => {
      const changes: UpdatePlannerSettingsDto = {
        foodsToAvoid: { allergens: [], catalogFoodIds: [ORANGE_ID] },
      };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({
        ...expectedPlannerSettings,
        ...changes,
      });
      expect(foodsService.assertCatalogFoodsExist).toHaveBeenCalledWith([
        ORANGE_ID,
      ]);
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(
        USER_ID,
        changes,
      );
    });

    it('should throw BadRequestException and write nothing when avoided foods are not in the catalog', async () => {
      foodsService.assertCatalogFoodsExist.mockRejectedValue(
        new BadRequestException(),
      );

      await expect(
        service.update(USER_ID, {
          foodsToAvoid: { allergens: [], catalogFoodIds: [ORANGE_ID] },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('should turn on automatic weekly generation when it is sent as true', async () => {
      const changes: UpdatePlannerSettingsDto = { isAutoGenerateEnabled: true };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({
        ...expectedPlannerSettings,
        ...changes,
      });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(
        USER_ID,
        changes,
      );
    });

    it('should save new targets when their macros add up to the calories', async () => {
      // 4 × 180 + 4 × 300 + 9 × 100 = 2820 kcal.
      const changes: UpdatePlannerSettingsDto = {
        nutritionTargets: {
          goalType: 'GAIN_MUSCLE',
          targetKcal: 2800,
          proteinG: 180,
          carbsG: 300,
          fatG: 100,
        },
      };
      mockUpdateApplying(changes);

      await expect(service.update(USER_ID, changes)).resolves.toEqual({
        ...expectedPlannerSettings,
        ...changes,
      });
    });

    it('should throw BadRequestException and write nothing when the macros do not add up to the calories', async () => {
      const changes: UpdatePlannerSettingsDto = {
        nutritionTargets: {
          ...expectedPlannerSettings.nutritionTargets,
          targetKcal: 3000,
        },
      };

      await expect(service.update(USER_ID, changes)).rejects.toThrow(
        BadRequestException,
      );
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and write nothing when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(
        service.update(USER_ID, { isAutoGenerateEnabled: true }),
      ).rejects.toThrow(NotFoundException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });

  describe('addFavoriteFood', () => {
    it('should save the favorite when the food is in the catalog', async () => {
      await service.addFavoriteFood(USER_ID, ORANGE_ID);

      expect(foodsService.assertCatalogFoodsExist).toHaveBeenCalledWith([
        ORANGE_ID,
      ]);
      expect(plannerSettingsRepository.addFavoriteFood).toHaveBeenCalledWith(
        USER_ID,
        ORANGE_ID,
      );
    });

    it('should write nothing when the food is already a favorite', async () => {
      await service.addFavoriteFood(USER_ID, BANANA_ID);

      expect(plannerSettingsRepository.addFavoriteFood).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException and write nothing when the food is not in the catalog', async () => {
      foodsService.assertCatalogFoodsExist.mockRejectedValue(
        new BadRequestException(),
      );

      await expect(service.addFavoriteFood(USER_ID, ORANGE_ID)).rejects.toThrow(
        BadRequestException,
      );
      expect(plannerSettingsRepository.addFavoriteFood).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException and write nothing when the favorites are full', async () => {
      const favoriteCatalogFoods = Array.from(
        { length: FAVORITE_FOODS_MAX },
        (_, index) => ({ id: `food-${index}` }),
      );
      plannerSettingsRepository.findByUserId.mockResolvedValue({
        ...storedPlannerSettings,
        favoriteCatalogFoods,
      });

      await expect(service.addFavoriteFood(USER_ID, ORANGE_ID)).rejects.toThrow(
        BadRequestException,
      );
      expect(plannerSettingsRepository.addFavoriteFood).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.addFavoriteFood(USER_ID, ORANGE_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('removeFavoriteFood', () => {
    it('should remove the favorite when the user has settings', async () => {
      await service.removeFavoriteFood(USER_ID, BANANA_ID);

      expect(plannerSettingsRepository.removeFavoriteFood).toHaveBeenCalledWith(
        USER_ID,
        BANANA_ID,
      );
    });

    it('should throw NotFoundException when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(
        service.removeFavoriteFood(USER_ID, BANANA_ID),
      ).rejects.toThrow(NotFoundException);
      expect(
        plannerSettingsRepository.removeFavoriteFood,
      ).not.toHaveBeenCalled();
    });
  });
});
