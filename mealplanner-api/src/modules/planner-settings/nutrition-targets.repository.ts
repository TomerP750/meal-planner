import { Injectable } from '@nestjs/common';
import type { NutritionTargets } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { UpdateNutritionTargetsDto } from './planner-settings.schemas';

@Injectable()
export class NutritionTargetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<NutritionTargets | null> {
    return this.prisma.nutritionTargets.findUnique({ where: { userId } });
  }

  updateByUserId(userId: string, data: UpdateNutritionTargetsDto): Promise<NutritionTargets> {
    return this.prisma.nutritionTargets.update({ where: { userId }, data });
  }
}
