import { Injectable } from '@nestjs/common';
import type { PlannerSettings } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { UpdatePlannerSettingsDto } from './planner-settings.schemas';

@Injectable()
export class PlannerSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<PlannerSettings | null> {
    return this.prisma.plannerSettings.findUnique({ where: { userId } });
  }

  updateByUserId(userId: string, data: UpdatePlannerSettingsDto): Promise<PlannerSettings> {
    return this.prisma.plannerSettings.update({ where: { userId }, data });
  }
}
