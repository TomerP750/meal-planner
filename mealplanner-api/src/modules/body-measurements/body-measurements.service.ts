import { Injectable, NotFoundException } from '@nestjs/common';
import type { BodyMeasurements } from '../../generated/prisma/client';
import type { BodyMeasurementsDto, UpdateBodyMeasurementsDto } from './body-measurements.schemas';
import { BodyMeasurementsRepository } from './body-measurements.repository';

// Body measurements are created at sign-up (UsersRepository.create), one per user, so there is no create here.
@Injectable()
export class BodyMeasurementsService {
  constructor(private readonly bodyMeasurementsRepository: BodyMeasurementsRepository) {}

  async getByUserId(userId: string): Promise<BodyMeasurementsDto> {
    const bodyMeasurements = await this.findByUserIdOrThrow(userId);
    return toBodyMeasurementsDto(bodyMeasurements);
  }

  /** Updates only the fields sent and returns the full measurements. 404 if the user has none. */
  async update(userId: string, data: UpdateBodyMeasurementsDto): Promise<BodyMeasurementsDto> {
    await this.findByUserIdOrThrow(userId);
    const updatedBodyMeasurements = await this.bodyMeasurementsRepository.updateByUserId(userId, data);
    return toBodyMeasurementsDto(updatedBodyMeasurements);
  }

  private async findByUserIdOrThrow(userId: string): Promise<BodyMeasurements> {
    const bodyMeasurements = await this.bodyMeasurementsRepository.findByUserId(userId);
    if (!bodyMeasurements) {
      throw new NotFoundException('Body measurements not found');
    }
    return bodyMeasurements;
  }
}

function toBodyMeasurementsDto({
  heightCm,
  weightKg,
  age,
  activityLevel,
  equationOption,
}: BodyMeasurements): BodyMeasurementsDto {
  return { heightCm, weightKg, age, activityLevel, equationOption };
}
