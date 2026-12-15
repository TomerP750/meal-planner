import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { NutritionTargets } from '../../generated/prisma/client';
import { NutritionTargetsRepository } from './nutrition-targets.repository';
import { NutritionTargetsService } from './nutrition-targets.service';
import type { NutritionTargetsDto, UpdateNutritionTargetsDto } from './planner-settings.schemas';

const USER_ID = '00000000-0000-4000-8000-000000000001';

// 4 × 150 + 4 × 250 + 9 × 89 = 2401 kcal, within 10% of 2400.
const storedNutritionTargets: NutritionTargets = {
  id: '00000000-0000-4000-8000-000000000030',
  userId: USER_ID,
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const expectedNutritionTargets: NutritionTargetsDto = {
  goalType: 'MAINTAIN',
  targetKcal: 2400,
  proteinG: 150,
  carbsG: 250,
  fatG: 89,
};

describe('NutritionTargetsService', () => {
  let service: NutritionTargetsService;
  let nutritionTargetsRepository: jest.Mocked<Pick<NutritionTargetsRepository, 'findByUserId' | 'updateByUserId'>>;

  beforeEach(async () => {
    nutritionTargetsRepository = {
      findByUserId: jest.fn<NutritionTargetsRepository['findByUserId']>().mockResolvedValue(storedNutritionTargets),
      updateByUserId: jest.fn<NutritionTargetsRepository['updateByUserId']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NutritionTargetsService,
        { provide: NutritionTargetsRepository, useValue: nutritionTargetsRepository },
      ],
    }).compile();

    service = module.get(NutritionTargetsService);
  });

  describe('getByUserId', () => {
    it('returns the user’s targets without ids or timestamps', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(expectedNutritionTargets);
      expect(nutritionTargetsRepository.findByUserId).toHaveBeenCalledWith(USER_ID);
    });

    it('rejects with not found when the user has no targets', async () => {
      nutritionTargetsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('saves a goal change alone, since it does not affect the macro sum', async () => {
      const changes: UpdateNutritionTargetsDto = { goalType: 'GAIN_MUSCLE' };
      nutritionTargetsRepository.updateByUserId.mockResolvedValue({ ...storedNutritionTargets, ...changes });

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedNutritionTargets, ...changes });
      expect(nutritionTargetsRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, changes);
    });

    it('saves a calorie change that still matches the stored macros within 10%', async () => {
      const changes: UpdateNutritionTargetsDto = { targetKcal: 2500 };
      nutritionTargetsRepository.updateByUserId.mockResolvedValue({ ...storedNutritionTargets, ...changes });

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedNutritionTargets, ...changes });
    });

    it('rejects a calorie change that no longer matches the stored macros, and writes nothing', async () => {
      await expect(service.update(USER_ID, { targetKcal: 3000 })).rejects.toThrow(BadRequestException);
      expect(nutritionTargetsRepository.updateByUserId).not.toHaveBeenCalled();
    });

    it('accepts calories and macros changed together when they add up', async () => {
      // 4 × 180 + 4 × 300 + 9 × 100 = 2820 kcal.
      const changes: UpdateNutritionTargetsDto = { targetKcal: 2800, proteinG: 180, carbsG: 300, fatG: 100 };
      nutritionTargetsRepository.updateByUserId.mockResolvedValue({ ...storedNutritionTargets, ...changes });

      await expect(service.update(USER_ID, changes)).resolves.toEqual({ ...expectedNutritionTargets, ...changes });
    });

    it('rejects with not found and writes nothing when the user has no targets', async () => {
      nutritionTargetsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.update(USER_ID, { goalType: 'LOSE_FAT' })).rejects.toThrow(NotFoundException);
      expect(nutritionTargetsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });
});
