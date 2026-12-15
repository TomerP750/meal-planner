import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma, type PlannerSettings } from '../../generated/prisma/client';
import { PlannerSettingsRepository } from './planner-settings.repository';
import type { PlannerSettingsDto, UpdatePlannerSettingsDto } from './planner-settings.schemas';
import { PlannerSettingsService } from './planner-settings.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';

const storedPlannerSettings: PlannerSettings = {
  id: '00000000-0000-4000-8000-000000000010',
  userId: USER_ID,
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  avoidAllergens: ['GLUTEN'],
  avoidedCatalogFoodIds: [],
  weeklyBudget: new Prisma.Decimal('350.5'),
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const expectedPlannerSettings: PlannerSettingsDto = {
  mealsPerDay: 4,
  includeSnack: false,
  dietType: 'OMNIVORE',
  varietyStyle: 'VARIETY',
  weeklyBudget: '350.5',
};

describe('PlannerSettingsService', () => {
  let service: PlannerSettingsService;
  let plannerSettingsRepository: jest.Mocked<Pick<PlannerSettingsRepository, 'findByUserId' | 'updateByUserId'>>;

  beforeEach(async () => {
    plannerSettingsRepository = {
      findByUserId: jest.fn<PlannerSettingsRepository['findByUserId']>().mockResolvedValue(storedPlannerSettings),
      updateByUserId: jest.fn<PlannerSettingsRepository['updateByUserId']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlannerSettingsService,
        { provide: PlannerSettingsRepository, useValue: plannerSettingsRepository },
      ],
    }).compile();

    service = module.get(PlannerSettingsService);
  });

  describe('getByUserId', () => {
    it('returns only the eating style of the user’s settings', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(expectedPlannerSettings);
      expect(plannerSettingsRepository.findByUserId).toHaveBeenCalledWith(USER_ID);
    });

    it('rejects with not found when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const changes: UpdatePlannerSettingsDto = { mealsPerDay: 5, includeSnack: true };

    it('saves only the sent fields and returns the updated eating style', async () => {
      plannerSettingsRepository.updateByUserId.mockResolvedValue({ ...storedPlannerSettings, ...changes });

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedPlannerSettings, ...changes });
      expect(plannerSettingsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('rejects with not found and writes nothing when the user has no settings', async () => {
      plannerSettingsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.update(USER_ID, changes)).rejects.toThrow(NotFoundException);
      expect(plannerSettingsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });
});
