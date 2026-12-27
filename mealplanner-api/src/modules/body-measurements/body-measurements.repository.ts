import { Injectable } from '@nestjs/common';
import type { BodyMeasurements } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { UpdateBodyMeasurementsDto } from './body-measurements.schemas';

@Injectable()
export class BodyMeasurementsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<BodyMeasurements | null> {
    return this.prisma.bodyMeasurements.findUnique({ where: { userId } });
  }

  updateByUserId(
    userId: string,
    data: UpdateBodyMeasurementsDto,
  ): Promise<BodyMeasurements> {
    return this.prisma.bodyMeasurements.update({ where: { userId }, data });
  }
}
