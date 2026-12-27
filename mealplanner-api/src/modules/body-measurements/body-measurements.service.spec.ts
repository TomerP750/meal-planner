import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { BodyMeasurements } from '../../generated/prisma/client';
import { BodyMeasurementsRepository } from './body-measurements.repository';
import type {
  BodyMeasurementsDto,
  UpdateBodyMeasurementsDto,
} from './body-measurements.schemas';
import { BodyMeasurementsService } from './body-measurements.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';

const storedBodyMeasurements: BodyMeasurements = {
  id: '00000000-0000-4000-8000-000000000020',
  userId: USER_ID,
  heightCm: 175,
  weightKg: 72.5,
  age: 30,
  equationOption: 'MALE',
  activityLevel: 'MODERATE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const expectedBodyMeasurements: BodyMeasurementsDto = {
  heightCm: 175,
  weightKg: 72.5,
  age: 30,
  equationOption: 'MALE',
  activityLevel: 'MODERATE',
};

describe('BodyMeasurementsService', () => {
  let service: BodyMeasurementsService;
  let bodyMeasurementsRepository: Mocked<
    Pick<BodyMeasurementsRepository, 'findByUserId' | 'updateByUserId'>
  >;

  beforeEach(async () => {
    bodyMeasurementsRepository = {
      findByUserId: vi
        .fn<BodyMeasurementsRepository['findByUserId']>()
        .mockResolvedValue(storedBodyMeasurements),
      updateByUserId: vi.fn<BodyMeasurementsRepository['updateByUserId']>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BodyMeasurementsService,
        {
          provide: BodyMeasurementsRepository,
          useValue: bodyMeasurementsRepository,
        },
      ],
    }).compile();

    service = module.get(BodyMeasurementsService);
  });

  describe('getByUserId', () => {
    it('should return the user’s measurements without ids or timestamps when they exist', async () => {
      await expect(service.getByUserId(USER_ID)).resolves.toEqual(
        expectedBodyMeasurements,
      );
      expect(bodyMeasurementsRepository.findByUserId).toHaveBeenCalledWith(
        USER_ID,
      );
    });

    it('should throw NotFoundException when the user has no measurements', async () => {
      bodyMeasurementsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.getByUserId(USER_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const changes: UpdateBodyMeasurementsDto = {
      weightKg: 70,
      activityLevel: 'ACTIVE',
    };

    it('should save only the sent fields and return the updated measurements when the user has measurements', async () => {
      bodyMeasurementsRepository.updateByUserId.mockResolvedValue({
        ...storedBodyMeasurements,
        ...changes,
      });

      await expect(service.update(USER_ID, changes)).resolves.toEqual({
        ...expectedBodyMeasurements,
        ...changes,
      });
      expect(bodyMeasurementsRepository.updateByUserId).toHaveBeenCalledWith(
        USER_ID,
        changes,
      );
    });

    it('should throw NotFoundException and write nothing when the user has no measurements', async () => {
      bodyMeasurementsRepository.findByUserId.mockResolvedValue(null);

      await expect(service.update(USER_ID, changes)).rejects.toThrow(
        NotFoundException,
      );
      expect(bodyMeasurementsRepository.updateByUserId).not.toHaveBeenCalled();
    });
  });
});
